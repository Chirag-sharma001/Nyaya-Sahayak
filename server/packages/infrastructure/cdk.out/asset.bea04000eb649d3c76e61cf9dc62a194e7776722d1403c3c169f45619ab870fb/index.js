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

// packages/lambda-functions/translation/glossary-manager/index.ts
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

// packages/lambda-functions/translation/glossary-manager/index.ts
var handler = async (event, context) => {
  try {
    logger.info("Retrieving glossary terms", {
      sourceLanguage: event.sourceLanguage,
      targetLanguage: event.targetLanguage
    });
    try {
      const dynamodb = new import_client_dynamodb.DynamoDBClient({ region: "us-east-1" });
      const queryCommand = new import_client_dynamodb.QueryCommand({
        TableName: process.env.GLOSSARY_TABLE,
        IndexName: "LanguageIndex",
        KeyConditionExpression: "sourceLanguage = :source AND targetLanguage = :target",
        ExpressionAttributeValues: {
          ":source": { S: event.sourceLanguage },
          ":target": { S: event.targetLanguage }
        }
      });
      const result = await dynamodb.send(queryCommand);
      const terms = result.Items?.map((item) => ({
        source: item.source.S || "",
        target: item.target.S || "",
        context: item.context.S || "general"
      })) || [];
      logger.info("Glossary terms retrieved from DynamoDB", { termCount: terms.length });
      return formatSuccessResponse({ terms });
    } catch (error) {
      logger.error("Failed to retrieve glossary terms from DynamoDB", error);
      return formatErrorResponse("DATABASE_ERROR", "Failed to retrieve glossary terms", 500);
    }
  } catch (error) {
    logger.error("Glossary manager error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to retrieve glossary", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
