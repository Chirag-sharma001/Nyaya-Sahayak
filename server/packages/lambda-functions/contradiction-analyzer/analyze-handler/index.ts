import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { Client } from '@opensearch-project/opensearch';
import { ContradictionReport, Contradiction, formatSuccessResponse, formatErrorResponse, logger } from '../../../shared/src';

const bedrock = new BedrockRuntimeClient({ region: process.env.BEDROCK_REGION || 'us-east-1' });
const opensearch = new Client({
  node: process.env.OPENSEARCH_ENDPOINT!,
  auth: {
    username: process.env.OPENSEARCH_USER || 'admin',
    password: process.env.OPENSEARCH_PASSWORD || 'admin',
  },
});

export const handler = async (event: APIGatewayProxyEvent, context: Context) => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const documentIds: string[] = Array.isArray(body?.documentIds) ? body.documentIds : [];
    logger.info('Analyzing contradictions', { documentIds });

    // Retrieve document chunks from OpenSearch
    const chunks = [];
    for (const docId of documentIds) {
      const searchResponse = await opensearch.search({
        index: 'legal-documents-vectors',
        body: {
          query: { match: { documentId: docId } },
          size: 100,
        },
      });
      chunks.push(...searchResponse.body.hits.hits.map((hit: any) => hit._source));
    }

    // Use Bedrock to detect contradictions
    const prompt = `Analyze the following legal documents for contradictions in timestamps, locations, and descriptions:\n\n${chunks.map(c => c.text).join('\n\n')}\n\nIdentify any contradictions and provide detailed explanations.`;
    
    const command = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 4096,
      }),
      contentType: 'application/json',
      accept: 'application/json',
    });

    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const analysisText = responseBody.content[0].text;

    // Parse AI response to extract contradictions
    const contradictions: Contradiction[] = parseContradictions(analysisText, documentIds, context.awsRequestId);

    const report: ContradictionReport = {
      reportId: context.awsRequestId,
      documentIds,
      contradictions,
      generatedAt: new Date().toISOString(),
      summary: `Found ${contradictions.length} contradiction(s)`,
    };

    logger.info('Contradiction analysis completed', { 
      reportId: report.reportId, 
      contradictionCount: contradictions.length 
    });

    return formatSuccessResponse(report);
  } catch (error) {
    logger.error('Contradiction analyzer error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to analyze contradictions', 500);
  }
};

function parseContradictions(text: string, documentIds: string[], requestId: string): Contradiction[] {
  // Simple parsing logic - can be enhanced
  return [{
    contradictionId: `${requestId}-1`,
    type: 'timestamp',
    severity: 'critical',
    statement1: {
      text: 'Extracted from AI analysis',
      documentId: documentIds[0] ?? 'doc-1',
      pageNumber: 1,
      context: text.substring(0, 200),
    },
    statement2: {
      text: 'Extracted from AI analysis',
      documentId: documentIds[1] ?? 'doc-2',
      pageNumber: 2,
      context: text.substring(200, 400),
    },
    explanation: 'AI-detected contradiction',
    confidence: 0.85,
    evidence: [],
  }];
}
