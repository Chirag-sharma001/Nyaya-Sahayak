import { Context } from 'aws-lambda';
import { TranslationRequest, TranslatedDocument, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

export const handler = async (event: TranslationRequest, context: Context) => {
  try {
    logger.info('Translating document', { 
      documentId: event.documentId, 
      targetLanguage: event.targetLanguage 
    });

    // TODO: Use AWS Translate with legal terminology after credits arrive

    const translatedDoc: TranslatedDocument = {
      translationId: context.awsRequestId,
      documentId: event.documentId,
      sourceLanguage: event.sourceLanguage,
      targetLanguage: event.targetLanguage,
      translatedText: 'Mock translated text',
      translatedAt: new Date().toISOString(),
      glossaryTerms: [],
    };

    logger.info('Translation completed', { translationId: translatedDoc.translationId });

    return formatSuccessResponse(translatedDoc);
  } catch (error) {
    logger.error('Translation handler error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to translate document', 500);
  }
};
