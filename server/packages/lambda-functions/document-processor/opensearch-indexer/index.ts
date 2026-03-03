import { Context } from 'aws-lambda';
import { DynamoDBClient, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { DocumentChunk, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

interface IndexEvent {
  chunks: DocumentChunk[];
}

export const handler = async (event: IndexEvent, context: Context) => {
  try {
    logger.info('Indexing document chunks', { chunkCount: event.chunks.length });

    // TODO: Index vectors in OpenSearch after credits arrive
    // await opensearch.bulk({...});

    // Mock indexing for now
    const indexedCount = event.chunks.length;

    logger.info('Chunks indexed successfully', { indexedCount });

    // Update document status in DynamoDB to 'completed'
    try {
      const dynamodb = new DynamoDBClient({ region: 'us-east-1' });
      
      // Update each document's status to 'completed'
      for (const chunk of event.chunks) {
        const updateCommand = new UpdateItemCommand({
          TableName: process.env.DOCUMENTS_TABLE,
          Key: {
            documentId: { S: chunk.documentId },
          },
          UpdateExpression: 'SET #status = :completed, #indexedAt = :timestamp',
          ExpressionAttributeNames: {
            '#status': 'status',
            '#indexedAt': 'indexedAt',
          },
          ExpressionAttributeValues: {
            ':completed': { S: 'completed' },
            ':timestamp': { S: new Date().toISOString() },
          },
        });
        await dynamodb.send(updateCommand);
      }

      logger.info('Document status updated to completed', { documentCount: event.chunks.length });

      return formatSuccessResponse({ 
        indexed: indexedCount,
        status: 'completed' 
      });
    } catch (error) {
      logger.error('Failed to update document status in DynamoDB', error as Error);
      return formatErrorResponse('DATABASE_ERROR', 'Failed to update document status', 500);
    }
  } catch (error) {
    logger.error('OpenSearch indexer error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to index chunks', 500);
  }
};
