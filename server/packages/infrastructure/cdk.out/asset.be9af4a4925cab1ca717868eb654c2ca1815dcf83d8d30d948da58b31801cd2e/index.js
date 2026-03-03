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

// packages/lambda-functions/contradiction-analyzer/analyze-handler/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);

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

// packages/lambda-functions/contradiction-analyzer/analyze-handler/index.ts
var handler = async (event, context) => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const documentIds = Array.isArray(body?.documentIds) ? body.documentIds : [];
    logger.info("Analyzing contradictions", { documentIds });
    const contradictions = [
      {
        contradictionId: `${context.awsRequestId}-1`,
        type: "timestamp",
        severity: "critical",
        statement1: {
          text: "Incident occurred at 10:00 AM",
          documentId: documentIds[0] ?? "doc-1",
          pageNumber: 1,
          context: "According to witness statement..."
        },
        statement2: {
          text: "Incident occurred at 2:00 PM",
          documentId: documentIds[1] ?? "doc-2",
          pageNumber: 2,
          context: "As per police report..."
        },
        explanation: "Conflicting timestamps for the same incident",
        confidence: 0.92,
        evidence: []
      }
    ];
    const report = {
      reportId: context.awsRequestId,
      documentIds,
      contradictions,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: `Found ${contradictions.length} contradiction(s)`
    };
    logger.info("Contradiction analysis completed", {
      reportId: report.reportId,
      contradictionCount: contradictions.length
    });
    return formatSuccessResponse(report);
  } catch (error) {
    logger.error("Contradiction analyzer error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to analyze contradictions", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
