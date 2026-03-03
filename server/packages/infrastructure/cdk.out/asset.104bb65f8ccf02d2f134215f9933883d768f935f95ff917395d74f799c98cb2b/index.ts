import { S3Event, Context } from 'aws-lambda';
import { DocumentMetadata, validateFileType, validateFileSize, formatSuccessResponse, formatErrorResponse, logger } from '@nyaya/shared';

export const handler = async (event: S3Event, context: Context) => {
  try {
    logger.info('Processing document upload', { requestId: context.awsRequestId });

    const record = event.Records[0];
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
    const size = record.s3.object.size;

    // Validate file type
    if (!validateFileType(key)) {
      logger.warn('Invalid file type', { fileName: key });
      return formatErrorResponse('INVALID_FILE_TYPE', 'File type not supported', 400);
    }

    // Validate file size
    if (!validateFileSize(size)) {
      logger.warn('File too large', { fileName: key, size });
      return formatErrorResponse('FILE_TOO_LARGE', 'File exceeds maximum size of 100MB', 400);
    }

    // Generate document metadata
    const metadata: DocumentMetadata = {
      documentId: context.awsRequestId,
      fileName: key.split('/').pop() || key,
      fileType: key.endsWith('.pdf') ? 'pdf' : key.match(/\.(jpg|jpeg|png)$/i) ? 'image' : 'docx',
      fileSize: size,
      uploadedBy: record.userIdentity?.principalId || 'unknown',
      uploadedAt: new Date().toISOString(),
      s3Key: key,
      status: 'pending',
    };

    // TODO: Save metadata to DynamoDB after AWS credits arrive
    logger.info('Document metadata generated', { documentId: metadata.documentId });

    // TODO: Trigger Textract processing after AWS credits arrive

    return formatSuccessResponse(metadata);
  } catch (error) {
    logger.error('Upload handler error', error as Error);
    return formatErrorResponse('INTERNAL_ERROR', 'Failed to process upload', 500);
  }
};
