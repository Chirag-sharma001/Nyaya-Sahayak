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

// packages/lambda-functions/document-processor/textract-processor/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_textract = require("@aws-sdk/client-textract");
var import_client_s3 = require("@aws-sdk/client-s3");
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

// packages/lambda-functions/document-processor/textract-processor/index.ts
var handler = async (event, context) => {
  try {
    logger.info("Processing document with Textract", { requestId: context.awsRequestId });
    const record = event.Records[0];
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    const s3 = new import_client_s3.S3Client({ region: "us-east-1" });
    const getObjectCommand = new import_client_s3.GetObjectCommand({
      Bucket: bucket,
      Key: key
    });
    const s3Response = await s3.send(getObjectCommand);
    const documentBytes = await s3Response.Body?.transformToByteArray();
    if (!documentBytes) {
      throw new Error("Failed to read document from S3");
    }
    const textract = new import_client_textract.TextractClient({ region: "us-east-1" });
    const analyzeCommand = new import_client_textract.AnalyzeDocumentCommand({
      Document: {
        Bytes: documentBytes
      },
      FeatureTypes: ["TABLES", "FORMS"]
    });
    const textractResult = await textract.send(analyzeCommand);
    const extractedText = {
      documentId: context.awsRequestId,
      fullText: extractTextFromTextract(textractResult),
      pages: extractPagesFromTextract(textractResult),
      extractedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    logger.info("Text extraction completed", {
      documentId: extractedText.documentId,
      pageCount: extractedText.pages.length
    });
    try {
      const dynamodb = new import_client_dynamodb.DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
      const putCommand = new import_client_dynamodb.PutItemCommand({
        TableName: process.env.DOCUMENTS_TABLE,
        Item: {
          documentId: { S: extractedText.documentId },
          extractedText: { S: extractedText.fullText },
          pages: { S: JSON.stringify(extractedText.pages) },
          extractedAt: { S: extractedText.extractedAt },
          status: { S: "extracted" }
        }
      });
      await dynamodb.send(putCommand);
      logger.info("Extracted text saved to DynamoDB", { documentId: extractedText.documentId });
    } catch (error) {
      logger.error("Failed to save extracted text to DynamoDB", error);
    }
    return formatSuccessResponse(extractedText);
  } catch (error) {
    logger.error("Textract processor error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to extract text", 500);
  }
};
function extractTextFromTextract(textractResult) {
  return textractResult?.Blocks?.filter((block) => block.BlockType === "LINE").map((block) => block.Text).join(" ") || "";
}
function extractPagesFromTextract(textractResult) {
  const pages = [];
  const blocksByPage = textractResult?.Blocks?.reduce((acc, block) => {
    const page = block.Page || 1;
    if (!acc[page]) acc[page] = [];
    acc[page].push(block);
    return acc;
  }, {}) || {};
  Object.keys(blocksByPage).forEach((pageNum) => {
    const pageBlocks = blocksByPage[pageNum];
    const text = pageBlocks.filter((block) => block.BlockType === "LINE").map((block) => block.Text).join(" ");
    pages.push({
      pageNumber: parseInt(pageNum),
      text,
      tables: [],
      // TODO: extract tables
      forms: []
      // TODO: extract forms
    });
  });
  return pages;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
