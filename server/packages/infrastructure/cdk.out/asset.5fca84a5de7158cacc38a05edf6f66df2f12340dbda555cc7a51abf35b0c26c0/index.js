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

// packages/lambda-functions/document-processor/get-upload-url/index.ts
var index_exports = {};
__export(index_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(index_exports);
var import_client_s3 = require("@aws-sdk/client-s3");
var import_s3_request_presigner = require("@aws-sdk/s3-request-presigner");
var import_client_dynamodb = require("@aws-sdk/client-dynamodb");

// node_modules/uuid/dist-node/stringify.js
var byteToHex = [];
for (let i = 0; i < 256; ++i) {
  byteToHex.push((i + 256).toString(16).slice(1));
}
function unsafeStringify(arr, offset = 0) {
  return (byteToHex[arr[offset + 0]] + byteToHex[arr[offset + 1]] + byteToHex[arr[offset + 2]] + byteToHex[arr[offset + 3]] + "-" + byteToHex[arr[offset + 4]] + byteToHex[arr[offset + 5]] + "-" + byteToHex[arr[offset + 6]] + byteToHex[arr[offset + 7]] + "-" + byteToHex[arr[offset + 8]] + byteToHex[arr[offset + 9]] + "-" + byteToHex[arr[offset + 10]] + byteToHex[arr[offset + 11]] + byteToHex[arr[offset + 12]] + byteToHex[arr[offset + 13]] + byteToHex[arr[offset + 14]] + byteToHex[arr[offset + 15]]).toLowerCase();
}

// node_modules/uuid/dist-node/rng.js
var import_node_crypto = require("node:crypto");
var rnds8Pool = new Uint8Array(256);
var poolPtr = rnds8Pool.length;
function rng() {
  if (poolPtr > rnds8Pool.length - 16) {
    (0, import_node_crypto.randomFillSync)(rnds8Pool);
    poolPtr = 0;
  }
  return rnds8Pool.slice(poolPtr, poolPtr += 16);
}

// node_modules/uuid/dist-node/native.js
var import_node_crypto2 = require("node:crypto");
var native_default = { randomUUID: import_node_crypto2.randomUUID };

// node_modules/uuid/dist-node/v4.js
function _v4(options, buf, offset) {
  options = options || {};
  const rnds = options.random ?? options.rng?.() ?? rng();
  if (rnds.length < 16) {
    throw new Error("Random bytes length must be >= 16");
  }
  rnds[6] = rnds[6] & 15 | 64;
  rnds[8] = rnds[8] & 63 | 128;
  if (buf) {
    offset = offset || 0;
    if (offset < 0 || offset + 16 > buf.length) {
      throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
    }
    for (let i = 0; i < 16; ++i) {
      buf[offset + i] = rnds[i];
    }
    return buf;
  }
  return unsafeStringify(rnds);
}
function v4(options, buf, offset) {
  if (native_default.randomUUID && !buf && !options) {
    return native_default.randomUUID();
  }
  return _v4(options, buf, offset);
}
var v4_default = v4;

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

// packages/lambda-functions/document-processor/get-upload-url/index.ts
var s3 = new import_client_s3.S3Client({ region: process.env.AWS_REGION || "us-east-1" });
var dynamodb = new import_client_dynamodb.DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
var handler = async (event, context) => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const { fileName, fileSize, uploadedBy } = body;
    if (!fileName || !fileSize) {
      return formatErrorResponse("VALIDATION_ERROR", "fileName and fileSize required", 400);
    }
    if (!validateFileType(fileName)) {
      return formatErrorResponse("INVALID_FILE_TYPE", "File type not supported", 400);
    }
    if (!validateFileSize(Number(fileSize))) {
      return formatErrorResponse("FILE_TOO_LARGE", "File exceeds 100MB", 400);
    }
    const documentId = v4_default();
    const s3Key = `uploads/${documentId}/${fileName}`;
    const command = new import_client_s3.PutObjectCommand({
      Bucket: process.env.DOCUMENT_BUCKET,
      Key: s3Key,
      ContentType: fileName.endsWith(".pdf") ? "application/pdf" : "image/jpeg"
    });
    const uploadUrl = await (0, import_s3_request_presigner.getSignedUrl)(s3, command, { expiresIn: 3600 });
    await dynamodb.send(new import_client_dynamodb.PutItemCommand({
      TableName: process.env.DOCUMENTS_TABLE,
      Item: {
        documentId: { S: documentId },
        fileName: { S: fileName },
        fileType: { S: fileName.endsWith(".pdf") ? "pdf" : "image" },
        fileSize: { N: fileSize.toString() },
        uploadedBy: { S: uploadedBy || "unknown" },
        uploadedAt: { S: (/* @__PURE__ */ new Date()).toISOString() },
        s3Key: { S: s3Key },
        status: { S: "pending" }
      }
    }));
    logger.info("Presigned URL generated", { documentId });
    return formatSuccessResponse({ upload: { documentId, uploadUrl, s3Key } });
  } catch (error) {
    logger.error("Upload URL generation error", error);
    return formatErrorResponse("INTERNAL_ERROR", "Failed to generate upload URL", 500);
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
