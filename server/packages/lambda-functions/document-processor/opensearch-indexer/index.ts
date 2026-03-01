import { Context } from 'aws-lambda';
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

    // TODO: Update document status in DynamoDB to 'completed'

    return formatSuccessResponse({ 
      indexed: indexedCount,
      status: 'completed' 
    });
  } catch (error) {
    logger.error('OpenSearch indexer error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to index chunks', 500);
  }
};
