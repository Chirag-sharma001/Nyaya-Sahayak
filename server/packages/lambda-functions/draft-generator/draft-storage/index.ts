import { Context } from 'aws-lambda';
import { GeneratedDraft, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

interface StorageRequest {
  draft: GeneratedDraft;
}

export const handler = async (event: StorageRequest, context: Context) => {
  try {
    logger.info('Storing draft', { draftId: event.draft.draftId });

    // TODO: Save draft to DynamoDB
    // TODO: Save draft file to S3

    const s3Url = `https://mock-s3-bucket.s3.amazonaws.com/drafts/${event.draft.draftId}.docx`;

    logger.info('Draft stored', { draftId: event.draft.draftId, url: s3Url });

    return formatSuccessResponse({ draftId: event.draft.draftId, url: s3Url });
  } catch (error) {
    logger.error('Draft storage error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to store draft', 500);
  }
};
