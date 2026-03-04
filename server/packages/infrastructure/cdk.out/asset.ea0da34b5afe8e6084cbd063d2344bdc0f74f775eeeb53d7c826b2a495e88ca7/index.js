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

// packages/lambda-functions/draft-generator/draft-storage/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_dynamodb = require("@aws-sdk/client-dynamodb");
var import_client_s3 = require("@aws-sdk/client-s3");

// packages/shared/src/utils/validation.ts
var MAX_FILE_SIZE = 100 * 1024 * 1024;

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

// packages/lambda-functions/draft-generator/draft-storage/index.ts
var handler = async (event, context) => {
  try {
    logger.info("Storing draft", { draftId: event.draft.draftId });
    try {
      const dynamodb = new import_client_dynamodb.DynamoDBClient({ region: "us-east-1" });
      const putCommand = new import_client_dynamodb.PutItemCommand({
        TableName: process.env.DRAFTS_TABLE,
        Item: {
          draftId: { S: event.draft.draftId },
          documentType: { S: event.draft.documentType },
          content: { S: event.draft.content },
          citations: { S: JSON.stringify(event.draft.citations) },
          generatedAt: { S: event.draft.generatedAt },
          status: { S: "completed" }
        }
      });
      await dynamodb.send(putCommand);
      logger.info("Draft metadata saved to DynamoDB", { draftId: event.draft.draftId });
    } catch (error) {
      logger.error("Failed to save draft metadata to DynamoDB", error);
      return formatErrorResponse("DATABASE_ERROR", "Failed to save draft metadata", 500);
    }
    try {
      const s3 = new import_client_s3.S3Client({ region: "us-east-1" });
      const putObjectCommand = new import_client_s3.PutObjectCommand({
        Bucket: process.env.DRAFTS_BUCKET,
        Key: `drafts/${event.draft.draftId}.docx`,
        Body: event.draft.content,
        ContentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });
      await s3.send(putObjectCommand);
      const s3Url = `https://s3.us-east-1.amazonaws.com/${process.env.DRAFTS_BUCKET}/drafts/${event.draft.draftId}.docx`;
      logger.info("Draft file saved to S3", { draftId: event.draft.draftId, url: s3Url });
      return formatSuccessResponse({ draftId: event.draft.draftId, url: s3Url });
    } catch (error) {
      logger.error("Failed to save draft file to S3", error);
      return formatErrorResponse("STORAGE_ERROR", "Failed to save draft file", 500);
    }
  } catch (error) {
    logger.error("Draft storage error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to store draft", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
