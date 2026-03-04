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

// packages/lambda-functions/document-processor/list-documents/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_dynamodb = require("@aws-sdk/client-dynamodb");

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

// packages/lambda-functions/document-processor/list-documents/index.ts
var dynamodb = new import_client_dynamodb.DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
var handler = async (event, context) => {
  try {
    const userId = event.queryStringParameters?.userId;
    let command;
    if (userId) {
      command = new import_client_dynamodb.QueryCommand({
        TableName: process.env.DOCUMENTS_TABLE,
        IndexName: "OwnerIndex",
        KeyConditionExpression: "ownerId = :userId",
        ExpressionAttributeValues: {
          ":userId": { S: userId }
        }
      });
    } else {
      command = new import_client_dynamodb.ScanCommand({
        TableName: process.env.DOCUMENTS_TABLE,
        Limit: 50
      });
    }
    const result = await dynamodb.send(command);
    const documents = (result.Items || []).map((item) => ({
      documentId: item.documentId?.S,
      fileName: item.fileName?.S,
      fileType: item.fileType?.S,
      fileSize: Number(item.fileSize?.N),
      uploadedBy: item.uploadedBy?.S,
      uploadedAt: item.uploadedAt?.S,
      status: item.status?.S
    }));
    logger.info("Documents retrieved", { count: documents.length });
    return formatSuccessResponse({ items: documents, total: documents.length, page: 1, pageSize: 50 });
  } catch (error) {
    logger.error("List documents error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to retrieve documents", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
