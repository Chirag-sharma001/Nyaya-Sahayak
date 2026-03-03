import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { TranslationRequest, TranslatedDocument, formatSuccessResponse, formatErrorResponse, logger } from '../../../shared/src';

export const handler = async (event: APIGatewayProxyEvent, context: Context) => {
  try {
    const body: TranslationRequest = event.body ? JSON.parse(event.body) : ({} as TranslationRequest);
    logger.info('Translating document', { 
      documentId: body.documentId, 
      targetLanguage: body.targetLanguage 
    });

    // TODO: Use AWS Translate with legal terminology after credits arrive

    const translatedDoc: TranslatedDocument = {
      translationId: context.awsRequestId,
      documentId: body.documentId,
      sourceLanguage: body.sourceLanguage ?? 'en',
      targetLanguage: body.targetLanguage,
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
