import { Context } from 'aws-lambda';
import { Template, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

interface TemplateRequest {
  documentType: string;
}

export const handler = async (event: TemplateRequest, context: Context) => {
  try {
    logger.info('Retrieving template', { documentType: event.documentType });

    // TODO: Retrieve template from DynamoDB

    const template: Template = {
      templateId: 'template-001',
      name: 'Bail Application Template',
      documentType: event.documentType,
      structure: 'Mock template structure',
    };

    logger.info('Template retrieved', { templateId: template.templateId });

    return formatSuccessResponse(template);
  } catch (error) {
    logger.error('Template manager error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to retrieve template', 500);
  }
};
