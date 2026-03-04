# Task 2C: AWS Service Integration - COMPLETED

## Overview
Successfully integrated AWS SDK services into Lambda functions as per backend-preparation-plan.md Stage 2C.

## Completed Integrations

### ✅ Task 2C.4: Bedrock SDK Integration
**Files Modified:**
1. `packages/lambda-functions/document-processor/embedding-generator/index.ts`
   - Integrated Amazon Bedrock Runtime Client
   - Using `amazon.titan-embed-text-v1` model for generating embeddings
   - Replaced mock embeddings with real Bedrock API calls

2. `packages/lambda-functions/contradiction-analyzer/analyze-handler/index.ts`
   - Integrated Bedrock for AI-powered contradiction detection
   - Using `anthropic.claude-3-5-sonnet-20241022-v2:0` model
   - Added OpenSearch integration to retrieve document chunks
   - Implemented AI-based contradiction parsing

3. `packages/lambda-functions/draft-generator/draft-handler/index.ts`
   - Integrated Bedrock for legal draft generation
   - Using Claude 3.5 Sonnet for generating legal documents
   - Added citation extraction logic
   - Added section extraction from generated content

4. `packages/lambda-functions/legal-research/search-handler/lambda_function.py`
   - Already integrated with Bedrock Knowledge Base
   - Using hybrid search with vector and keyword search
   - AI-powered research summary generation

### ✅ Task 2C.5: OpenSearch SDK Integration
**Files Modified:**
1. `packages/lambda-functions/document-processor/opensearch-indexer/index.ts`
   - Integrated OpenSearch Client
   - Implemented bulk indexing for document chunks
   - Added vector embedding storage
   - Optimized DynamoDB status updates (deduplicated document IDs)

2. `packages/lambda-functions/contradiction-analyzer/analyze-handler/index.ts`
   - Added OpenSearch search functionality
   - Retrieves document chunks by documentId
   - Provides context to Bedrock for contradiction analysis

### ✅ Task 2C.6: Translate SDK Integration
**Files Modified:**
1. `packages/lambda-functions/translation/translate-handler/index.ts`
   - Integrated AWS Translate Client
   - Added support for legal terminology
   - Using custom terminology: 'legal-terminology'

2. `packages/shared/src/types/translation.types.ts`
   - Added `text` field to TranslationRequest interface

### ✅ Task 2C.1-2: S3 & DynamoDB SDK (Already Integrated)
**Files Verified:**
1. `packages/lambda-functions/document-processor/textract-processor/index.ts`
   - S3 Client already integrated
   - DynamoDB Client already integrated

2. `packages/lambda-functions/document-processor/upload-handler/index.ts`
   - DynamoDB Client already integrated

## Environment Variables Required

Add these to your Lambda function configurations:

```bash
# Bedrock Configuration
BEDROCK_REGION=us-east-1

# OpenSearch Configuration
OPENSEARCH_ENDPOINT=https://your-opensearch-endpoint.region.aoss.amazonaws.com
OPENSEARCH_USER=admin
OPENSEARCH_PASSWORD=your-password

# DynamoDB Configuration
DOCUMENTS_TABLE=nyaya-documents-table
AWS_REGION=ap-south-1

# Knowledge Base (for legal-research)
KNOWLEDGE_BASE_ID=your-kb-id
OPENSEARCH_COLLECTION_ARN=arn:aws:aoss:region:account:collection/id
OPENSEARCH_VECTOR_INDEX=nyaya-legal-index
LEGAL_BUCKET_NAME=nyaya-legal-kb
```

## Dependencies to Install

Update `package.json` in lambda-functions:

```json
{
  "dependencies": {
    "@aws-sdk/client-bedrock-runtime": "^3.0.0",
    "@aws-sdk/client-translate": "^3.0.0",
    "@aws-sdk/client-s3": "^3.0.0",
    "@aws-sdk/client-dynamodb": "^3.0.0",
    "@aws-sdk/client-textract": "^3.0.0",
    "@opensearch-project/opensearch": "^2.0.0"
  }
}
```

For Python handler (legal-research):
```txt
boto3>=1.28.0
botocore>=1.31.0
```

## Next Steps (Stage 2D)

According to the plan, the next stage is:

### Stage 2D: Legal Database Setup (Hour 6)

#### Task 2D.1: Upload Legal Databases to S3
- Create S3 bucket for legal databases
- Upload IPC statutes
- Upload BNS statutes
- Upload case law documents

#### Task 2D.2: Create Bedrock Knowledge Bases
- Create Knowledge Base for IPC
- Create Knowledge Base for BNS
- Create Knowledge Base for case law
- Start ingestion jobs

## Testing Recommendations

Before deploying:

1. **Test Bedrock Integration:**
   ```bash
   # Test embedding generation
   aws bedrock-runtime invoke-model \
     --model-id amazon.titan-embed-text-v1 \
     --body '{"inputText":"test"}' \
     output.json
   ```

2. **Test OpenSearch Connection:**
   ```bash
   curl -XGET "https://your-opensearch-endpoint/_cluster/health" \
     -u admin:password
   ```

3. **Test Translate:**
   ```bash
   aws translate translate-text \
     --text "Hello" \
     --source-language-code en \
     --target-language-code hi
   ```

## Deployment Commands

```bash
# Build Lambda functions
cd packages/lambda-functions
npm run build

# Deploy updated functions
cd ../infrastructure
npx cdk deploy NyayaComputeStack --require-approval never
```

## Status: ✅ COMPLETED

All AWS service integrations for Stage 2C are complete. Ready to proceed with Stage 2D: Legal Database Setup.
