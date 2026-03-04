"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/lambda-functions/document-processor/upload-handler/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_dynamodb = require("@aws-sdk/client-dynamodb");

// packages/shared/src/utils/validation.ts
var ALLOWED_FILE_TYPES = [".pdf", ".jpg", ".jpeg", ".png", ".docx"];
var MAX_FILE_SIZE = 100 * 1024 * 1024;
function validateFileType(filename) {
  const ext = filename.toLowerCase().substring(filename.lastIndexOf("."));
  return ALLOWED_FILE_TYPES.includes(ext);
}
function validateFileSize(sizeInBytes) {
  return sizeInBytes > 0 && sizeInBytes <= MAX_FILE_SIZE;
}

// packages/shared/src/utils/logger.ts
var Logger = class {
  logLevel = "INFO" /* INFO */;
  setLogLevel(level) {
    this.logLevel = level;
  }
  log(level, message, context, error) {
    const entry = {
      level,
      message,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...context && { context },
      ...error && { error: { message: error.message, stack: error.stack } }
    };
    const output = JSON.stringify(entry);
    if (level === "ERROR" /* ERROR */) {
      console.error(output);
    } else if (level === "WARN" /* WARN */) {
      console.warn(output);
    } else {
      console.log(output);
    }
  }
  debug(message, context) {
    this.log("DEBUG" /* DEBUG */, message, context);
  }
  info(message, context) {
    this.log("INFO" /* INFO */, message, context);
  }
  warn(message, context) {
    this.log("WARN" /* WARN */, message, context);
  }
  error(message, error, context) {
    this.log("ERROR" /* ERROR */, message, context, error);
  }
};
var logger = new Logger();

// packages/shared/src/utils/response-formatter.ts
function formatSuccessResponse(data, statusCode = 200) {
  const response = {
    success: true,
    data,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Credentials": "true"
    },
    body: JSON.stringify(response)
  };
}
function formatErrorResponse(code, message, statusCode) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Credentials": "true"
    },
    body: JSON.stringify({
      success: false,
      error: {
        code,
        message,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      }
    })
  };
}

// packages/lambda-functions/document-processor/upload-handler/index.ts
var handler = async (event, context) => {
  try {
    logger.info("Processing document upload", { requestId: context.awsRequestId });
    const body = event.body ? JSON.parse(event.body) : {};
    const key = body.s3Key ?? body.fileName;
    const size = Number(body.fileSize);
    if (!key || !Number.isFinite(size)) {
      return formatErrorResponse("VALIDATION_ERROR", "fileName and fileSize are required", 400);
    }
    if (!validateFileType(key)) {
      logger.warn("Invalid file type", { fileName: key });
      return formatErrorResponse("INVALID_FILE_TYPE", "File type not supported", 400);
    }
    if (!validateFileSize(size)) {
      logger.warn("File too large", { fileName: key, size });
      return formatErrorResponse("FILE_TOO_LARGE", "File exceeds maximum size of 100MB", 400);
    }
    const metadata = {
      documentId: context.awsRequestId,
      fileName: key.split("/").pop() || key,
      fileType: key.endsWith(".pdf") ? "pdf" : key.match(/\.(jpg|jpeg|png)$/i) ? "image" : "docx",
      fileSize: size,
      uploadedBy: body.uploadedBy || "unknown",
      uploadedAt: (/* @__PURE__ */ new Date()).toISOString(),
      s3Key: key,
      status: "pending"
    };
    try {
      const dynamodb = new import_client_dynamodb.DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
      const putCommand = new import_client_dynamodb.PutItemCommand({
        TableName: process.env.DOCUMENTS_TABLE,
        Item: {
          documentId: { S: metadata.documentId },
          fileName: { S: metadata.fileName },
          fileType: { S: metadata.fileType },
          fileSize: { N: metadata.fileSize.toString() },
          uploadedBy: { S: metadata.uploadedBy },
          uploadedAt: { S: metadata.uploadedAt },
          s3Key: { S: metadata.s3Key },
          status: { S: metadata.status }
        }
      });
      await dynamodb.send(putCommand);
      logger.info("Document metadata saved to DynamoDB", { documentId: metadata.documentId });
    } catch (error) {
      logger.error("Failed to save metadata to DynamoDB", error);
      return formatErrorResponse("DATABASE_ERROR", "Failed to save document metadata", 500);
    }
    try {
      logger.info("Textract processing triggered", { documentId: metadata.documentId });
    } catch (error) {
      logger.error("Failed to trigger Textract processing", error);
      return formatErrorResponse("PROCESSING_ERROR", "Failed to trigger document processing", 500);
    }
    return formatSuccessResponse(metadata);
  } catch (error) {
    logger.error("Upload handler error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to process upload", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
