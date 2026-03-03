import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { DraftRequest, GeneratedDraft, formatSuccessResponse, formatErrorResponse, logger } from '../../../shared/src';

export const handler = async (event: APIGatewayProxyEvent, context: Context) => {
  try {
    const body: DraftRequest = event.body ? JSON.parse(event.body) : ({} as DraftRequest);
    logger.info('Generating legal draft', { documentType: body.documentType });

    // TODO: Use Bedrock to generate draft with citations

    const draft: GeneratedDraft = {
      draftId: context.awsRequestId,
      documentType: body.documentType,
      content: 'Mock generated legal draft content',
      citations: ['AIR 2023 SC 1234'],
      generatedAt: new Date().toISOString(),
      metadata: {
        wordCount: 500,
        citationCount: 1,
        sections: ['Introduction', 'Facts', 'Arguments', 'Prayer'],
      },
    };

    logger.info('Draft generated', { draftId: draft.draftId });

    return formatSuccessResponse(draft);
  } catch (error) {
    logger.error('Draft handler error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to generate draft', 500);
  }
};
