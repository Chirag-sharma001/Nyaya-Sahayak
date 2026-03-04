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

// packages/lambda-functions/draft-generator/draft-handler/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_bedrock_runtime = require("@aws-sdk/client-bedrock-runtime");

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

// packages/lambda-functions/draft-generator/draft-handler/index.ts
var bedrock = new import_client_bedrock_runtime.BedrockRuntimeClient({ region: process.env.BEDROCK_REGION || "us-east-1" });
var handler = async (event, context) => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    logger.info("Generating legal draft", { documentType: body.documentType });
    const prompt = `Generate a ${body.documentType} legal document with the following details:
${JSON.stringify(body.caseFacts)}

Include relevant legal citations and follow Indian legal format.`;
    const command = new import_client_bedrock_runtime.InvokeModelCommand({
      modelId: "anthropic.claude-3-5-sonnet-20241022-v2:0",
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 8e3
      }),
      contentType: "application/json",
      accept: "application/json"
    });
    const response = await bedrock.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const generatedContent = responseBody.content[0].text;
    const citations = extractCitations(generatedContent);
    const draft = {
      draftId: context.awsRequestId,
      documentType: body.documentType,
      content: generatedContent,
      citations,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      metadata: {
        wordCount: generatedContent.split(/\s+/).length,
        citationCount: citations.length,
        sections: extractSections(generatedContent)
      }
    };
    logger.info("Draft generated", { draftId: draft.draftId });
    return formatSuccessResponse(draft);
  } catch (error) {
    logger.error("Draft handler error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to generate draft", 500);
  }
};
function extractCitations(text) {
  const citationPattern = /AIR\s+\d{4}\s+[A-Z]+\s+\d+|\d{4}\s+SCC\s+\d+/g;
  return text.match(citationPattern) || [];
}
function extractSections(text) {
  const sectionPattern = /^#+\s+(.+)$/gm;
  const matches = text.matchAll(sectionPattern);
  return Array.from(matches, (m) => m[1]);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
