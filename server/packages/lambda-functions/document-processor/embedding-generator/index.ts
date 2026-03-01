import { Context } from 'aws-lambda';
import { DocumentChunk, chunkText, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

interface EmbeddingEvent {
  documentId: string;
  text: string;
  pageNumber: number;
}

export const handler = async (event: EmbeddingEvent, context: Context) => {
  try {
    logger.info('Generating embeddings', { documentId: event.documentId });

    // Chunk the text
    const chunks = chunkText(event.text, event.documentId, event.pageNumber);

    // TODO: Generate embeddings using Bedrock Titan after credits arrive
    // const embeddings = await bedrock.invokeModel({...});

    // Mock embeddings for now
    const chunksWithEmbeddings: DocumentChunk[] = chunks.map((chunk) => ({
      ...chunk,
      embedding: Array(1536).fill(0).map(() => Math.random()),
    }));

    logger.info('Embeddings generated', { 
      documentId: event.documentId, 
      chunkCount: chunksWithEmbeddings.length 
    });

    // TODO: Trigger OpenSearch indexing

    return formatSuccessResponse({ chunks: chunksWithEmbeddings });
  } catch (error) {
    logger.error('Embedding generator error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to generate embeddings', 500);
  }
};
