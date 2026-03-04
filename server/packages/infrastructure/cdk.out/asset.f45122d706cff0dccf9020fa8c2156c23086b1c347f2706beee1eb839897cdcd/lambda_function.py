import json
import os
import logging
from typing import Dict, List, Any, Optional
import boto3
from botocore.exceptions import ClientError

# Configure logging
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# AWS Services
bedrock_client = boto3.client('bedrock-runtime')
opensearch_client = boto3.client('opensearchserverless')
s3_client = boto3.client('s3')

# Environment variables
KNOWLEDGE_BASE_ID = os.environ.get('KNOWLEDGE_BASE_ID')
OPENSEARCH_COLLECTION_ARN = os.environ.get('OPENSEARCH_COLLECTION_ARN')
OPENSEARCH_VECTOR_INDEX = os.environ.get('OPENSEARCH_VECTOR_INDEX', 'nyaya-legal-index')
LEGAL_BUCKET_NAME = os.environ.get('LEGAL_BUCKET_NAME', 'nyaya-legal-kb')

class ResearchServiceError(Exception):
    """Custom exception for research service errors"""
    def __init__(self, code: str, message: str, status: int = 500):
        self.code = code
        self.message = message
        self.status = status
        super().__init__(message)

def format_success_response(data: Any) -> Dict[str, Any]:
    """Format successful API response"""
    return {
        'statusCode': 200,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        },
        'body': json.dumps({
            'data': data,
            'message': 'Success'
        })
    }

def format_error_response(code: str, message: str, status: int = 500) -> Dict[str, Any]:
    """Format error API response"""
    return {
        'statusCode': status,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        },
        'body': json.dumps({
            'error': {
                'code': code,
                'message': message
            }
        })
    }

def validate_input(event: Dict[str, Any]) -> Dict[str, Any]:
    """Validate and parse input from API Gateway event"""
    try:
        if 'body' not in event:
            raise ResearchServiceError('INVALID_INPUT', 'Request body is required', 400)
        
        body = json.loads(event['body'])
        
        query = body.get('query', '').strip()
        if not query:
            raise ResearchServiceError('INVALID_INPUT', 'Search query is required', 400)
        
        filters = body.get('filters', {})
        
        # Validate filters
        if not isinstance(filters, dict):
            filters = {}
        
        return {
            'query': query,
            'filters': filters,
            'limit': body.get('limit', 10),
            'offset': body.get('offset', 0)
        }
    
    except json.JSONDecodeError:
        raise ResearchServiceError('INVALID_INPUT', 'Invalid JSON in request body', 400)
    except Exception as e:
        raise ResearchServiceError('VALIDATION_ERROR', f'Input validation failed: {str(e)}', 400)

def search_knowledge_base(query: str, filters: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Search Bedrock Knowledge Base for relevant documents"""
    if not KNOWLEDGE_BASE_ID:
        logger.warning("KNOWLEDGE_BASE_ID not configured, skipping knowledge base search")
        return []
    
    try:
        # Prepare knowledge base configuration
        kb_config = {
            'knowledgeBaseId': KNOWLEDGE_BASE_ID,
            'retrievalConfiguration': {
                'vectorSearchConfiguration': {
                    'numberOfResults': 10,
                    'overrideSearchType': 'HYBRID'  # Use hybrid search for better results
                }
            }
        }
        
        # Add filters if provided
        if filters:
            filter_conditions = []
            
            if 'courts' in filters and filters['courts']:
                court_filter = {
                    'equals': {
                        'key': 'court',
                        'value': filters['courts'][0]  # Use first court for simplicity
                    }
                }
                filter_conditions.append(court_filter)
            
            if 'dateRange' in filters and filters['dateRange']:
                date_filter = {
                    'range': {
                        'key': 'date',
                        'range': {
                            'gte': filters['dateRange']['from'],
                            'lte': filters['dateRange']['to']
                        }
                    }
                }
                filter_conditions.append(date_filter)
            
            if filter_conditions:
                kb_config['retrievalConfiguration']['vectorSearchConfiguration']['filter'] = {
                    'andAll': filter_conditions
                }
        
        # Search knowledge base
        response = bedrock_client.retrieve_and_generate(
            input={
                'text': query
            },
            retrieveAndGenerateConfiguration={
                'type': 'KNOWLEDGE_BASE',
                'knowledgeBaseConfiguration': kb_config
            }
        )
        
        # Extract relevant documents
        results = []
        if 'retrievalResults' in response:
            for doc in response['retrievalResults']:
                results.append({
                    'documentId': doc.get('location', {}).get('s3Location', {}).get('uri', ''),
                    'title': doc.get('metadata', {}).get('title', 'Untitled Document'),
                    'citation': doc.get('metadata', {}).get('citation', ''),
                    'court': doc.get('metadata', {}).get('court', ''),
                    'date': doc.get('metadata', {}).get('date', ''),
                    'summary': doc.get('content', {}).get('text', ''),
                    'relevanceScore': doc.get('score', 0.5),
                    'sections': doc.get('metadata', {}).get('sections', [])
                })
        
        logger.info(f"Knowledge base search returned {len(results)} results")
        return results
        
    except ClientError as e:
        logger.error(f"Knowledge base search failed: {e}")
        return []
    except Exception as e:
        logger.error(f"Unexpected error in knowledge base search: {e}")
        return []

def search_opensearch(query: str, filters: Dict[str, Any], limit: int = 10) -> List[Dict[str, Any]]:
    """Search OpenSearch for legal documents"""
    if not OPENSEARCH_COLLECTION_ARN:
        logger.warning("OPENSEARCH_COLLECTION_ARN not configured, skipping OpenSearch search")
        return []
    
    try:
        # Prepare search query
        search_query = {
            'size': limit,
            'query': {
                'bool': {
                    'must': [
                        {
                            'multi_match': {
                                'query': query,
                                'fields': ['title^2', 'content', 'citation', 'court'],
                                'type': 'best_fields',
                                'fuzziness': 'AUTO'
                            }
                        }
                    ]
                }
            },
            'sort': [
                {'_score': {'order': 'desc'}},
                {'date': {'order': 'desc'}}
            ]
        }
        
        # Add filters
        if filters:
            bool_query = search_query['query']['bool']
            
            if 'courts' in filters and filters['courts']:
                court_filter = {
                    'terms': {
                        'court.keyword': filters['courts']
                    }
                }
                bool_query['must'].append(court_filter)
            
            if 'dateRange' in filters and filters['dateRange']:
                date_filter = {
                    'range': {
                        'date': {
                            'gte': filters['dateRange']['from'],
                            'lte': filters['dateRange']['to']
                        }
                    }
                }
                bool_query['must'].append(date_filter)
            
            if 'sections' in filters and filters['sections']:
                section_filter = {
                    'terms': {
                        'sections.keyword': filters['sections']
                    }
                }
                bool_query['must'].append(section_filter)
        
        # Execute search
        response = opensearch_client.search(
            collectionArn=OPENSEARCH_COLLECTION_ARN,
            indexName=OPENSEARCH_VECTOR_INDEX,
            body=search_query
        )
        
        # Process results
        results = []
        if 'hits' in response and 'hits' in response['hits']:
            for hit in response['hits']['hits']:
                source = hit['_source']
                results.append({
                    'documentId': source.get('documentId', hit['_id']),
                    'title': source.get('title', 'Untitled Document'),
                    'citation': source.get('citation', ''),
                    'court': source.get('court', ''),
                    'date': source.get('date', ''),
                    'summary': source.get('content', '')[:500],  # Truncate long content
                    'relevanceScore': hit['_score'],
                    'sections': source.get('sections', [])
                })
        
        logger.info(f"OpenSearch search returned {len(results)} results")
        return results
        
    except ClientError as e:
        logger.error(f"OpenSearch search failed: {e}")
        return []
    except Exception as e:
        logger.error(f"Unexpected error in OpenSearch search: {e}")
        return []

def generate_research_summary(query: str, documents: List[Dict[str, Any]]) -> str:
    """Generate a research summary using Bedrock"""
    if not documents:
        return "No relevant documents found for the given query."
    
    try:
        # Prepare context from top documents
        context = ""
        for i, doc in enumerate(documents[:3]):  # Use top 3 documents
            context += f"Document {i+1}: {doc.get('title', '')}\n"
            context += f"Citation: {doc.get('citation', '')}\n"
            context += f"Summary: {doc.get('summary', '')[:200]}...\n\n"
        
        # Prepare prompt for Bedrock
        prompt = f"""Based on the following legal documents, provide a comprehensive research summary for the query: "{query}"

Context:
{context}

Please provide:
1. A brief summary of the key legal principles found
2. Relevant case citations and their significance
3. Any conflicting interpretations if present
4. Practical implications for legal practice

Keep the summary concise but informative, focusing on the most relevant information for a legal professional."""
        
        # Call Bedrock for text generation
        response = bedrock_client.invoke_model(
            modelId='anthropic.claude-v2',
            contentType='application/json',
            accept='application/json',
            body=json.dumps({
                'prompt': prompt,
                'max_tokens_to_sample': 1000,
                'temperature': 0.1,
                'top_p': 0.9
            })
        )
        
        response_body = json.loads(response['body'].read())
        summary = response_body.get('completion', '').strip()
        
        return summary if summary else "Research summary generation completed."
        
    except Exception as e:
        logger.error(f"Failed to generate research summary: {e}")
        return "Research summary generation failed."

def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Main Lambda handler for legal research search"""
    try:
        logger.info(f"Received event: {json.dumps(event)}")
        
        # Validate input
        input_data = validate_input(event)
        query = input_data['query']
        filters = input_data['filters']
        limit = input_data['limit']
        
        logger.info(f"Processing search query: {query}")
        
        # Perform searches
        kb_results = search_knowledge_base(query, filters)
        os_results = search_opensearch(query, filters, limit)
        
        # Combine and deduplicate results
        all_results = kb_results + os_results
        
        # Remove duplicates based on documentId
        seen_ids = set()
        unique_results = []
        for result in all_results:
            doc_id = result.get('documentId', '')
            if doc_id and doc_id not in seen_ids:
                seen_ids.add(doc_id)
                unique_results.append(result)
        
        # Sort by relevance score
        unique_results.sort(key=lambda x: x.get('relevanceScore', 0), reverse=True)
        
        # Limit results
        final_results = unique_results[:limit]
        
        # Generate research summary
        summary = generate_research_summary(query, final_results)
        
        # Prepare response
        search_result = {
            'results': final_results,
            'total': len(final_results),
            'query': query,
            'summary': summary
        }
        
        logger.info(f"Search completed successfully. Found {len(final_results)} results.")
        
        return format_success_response(search_result)
        
    except ResearchServiceError as e:
        logger.error(f"Research service error: {e}")
        return format_error_response(e.code, e.message, e.status)
    except Exception as e:
        logger.error(f"Unexpected error: {e}")
        return format_error_response('INTERNAL_ERROR', 'An unexpected error occurred', 500)