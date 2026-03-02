## Nyaya-Sahayak API Reference

This document describes the public HTTP APIs exposed by the Nyaya-Sahayak backend.  
All endpoints are designed to be fronted by API Gateway with Cognito-based authentication.

---

## Base URL and Versioning

- **Base URL (production)**: `https://<api-gateway-id>.execute-api.<region>.amazonaws.com/prod`
- **Base URL (staging/localstack)**: configured via environment (for local testing, see `development-guide.md`)
- **Versioning**: initial release is unversioned; future versions will use `/v{n}` prefixes.

---

## Authentication

- **Auth mechanism**: Amazon Cognito User Pools (JWT bearer tokens)
- **Header**: `Authorization: Bearer <id_or_access_token>`
- **Unauthenticated endpoints**: none in Phase 1 (everything requires a logged-in user)

If the token is missing, expired, or invalid, the API returns:

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "timestamp": "2026-03-02T12:00:00.000Z"
  }
}
```

---

## Common Response Structure

Successful responses (via `formatSuccessResponse`) follow this shape:

```json
{
  "success": true,
  "data": { "...": "..." },
  "timestamp": "2026-03-02T12:00:00.000Z"
}
```

Errors (via `createErrorResponse` / `formatErrorResponse`) follow:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "File type .exe is not allowed",
    "details": { "...": "..." },
    "timestamp": "2026-03-02T12:00:00.000Z"
  }
}
```

Standard error codes include (non‑exhaustive): `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`.

---

## 1. Document Upload

- **Endpoint**: `POST /documents`
- **Auth**: **required**
- **Description**: Upload FIRs, charge sheets, orders, or other legal documents for processing and indexing.

### Request

- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `file` (required): binary file. Allowed types: `.pdf`, `.jpg`, `.jpeg`, `.png`, `.docx`
  - `category` (optional): `"fir" | "chargesheet" | "order" | "judgment" | "other"`
  - `tags` (optional): comma‑separated string or JSON array of tags

### Example

```bash
curl -X POST "$API_URL/documents" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/fir.pdf" \
  -F "category=fir" \
  -F "tags=[\"bail\",\"ndps\"]"
```

### Successful Response

```json
{
  "success": true,
  "data": {
    "documentId": "doc_123",
    "fileName": "fir.pdf",
    "fileType": "pdf",
    "pageCount": 7,
    "uploadedBy": "user_abc",
    "uploadedAt": "2026-03-02T11:30:00.000Z"
  },
  "timestamp": "2026-03-02T11:30:01.000Z"
}
```

---

## 2. Contradiction Analysis

- **Endpoint**: `POST /analysis/contradictions`
- **Auth**: **required**
- **Description**: Detect factual contradictions across one or more documents in a case.

### Request

- **Content-Type**: `application/json`

```json
{
  "documentIds": ["doc_123", "doc_456"],
  "threshold": 0.6
}
```

- `documentIds` (required): non‑empty array of document IDs
- `threshold` (optional): minimum confidence (0–1) to include a contradiction

### Successful Response

```json
{
  "success": true,
  "data": {
    "reportId": "rep_789",
    "summary": "2 critical and 1 moderate contradictions found.",
    "contradictions": [
      {
        "statement1": "Incident occurred at 10:00 PM.",
        "statement2": "Incident occurred at 7:00 PM.",
        "field": "timestamp",
        "severity": "critical",
        "confidence": 0.92,
        "evidence": [
          { "documentId": "doc_123", "page": 2 },
          { "documentId": "doc_456", "page": 1 }
        ]
      }
    ]
  },
  "timestamp": "2026-03-02T11:45:00.000Z"
}
```

---

## 3. Legal Research

- **Endpoint**: `POST /research/search`
- **Auth**: **required**
- **Description**: Perform hybrid search over statutes, case law, and uploaded documents.

### Request

```json
{
  "query": "bail provisions in NDPS Act for first-time offenders",
  "filters": {
    "courts": ["Supreme Court", "Delhi High Court"],
    "fromYear": 2015,
    "toYear": 2026
  },
  "page": 1,
  "pageSize": 10
}
```

- `query` (required): free‑text query
- `filters` (optional): struct with court and date filters
- `page`, `pageSize` (optional): pagination parameters

### Successful Response

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "case_001",
        "title": "State v. Kumar",
        "citation": "AIR 2023 SC 1234",
        "court": "Supreme Court",
        "date": "2023-01-15",
        "summary": "Guidelines on granting bail under NDPS for first-time offenders.",
        "score": 0.87
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  },
  "timestamp": "2026-03-02T11:50:00.000Z"
}
```

---

## 4. Draft Generation

- **Endpoint**: `POST /drafts`
- **Auth**: **required**
- **Description**: Generate drafts (e.g., bail applications) using case facts and precedents.

### Request

```json
{
  "documentType": "bail_application",
  "caseFacts": {
    "parties": {
      "petitioner": "Rahul Kumar",
      "respondent": "State (NCT of Delhi)"
    },
    "firNumber": "123/2024",
    "policeStation": "PS Saket",
    "offences": ["NDPS Act, Section 21(b)"],
    "facts": "Applicant was arrested on ...",
    "reliefSought": "Grant of regular bail"
  }
}
```

### Successful Response

```json
{
  "success": true,
  "data": {
    "draftId": "draft_001",
    "documentType": "bail_application",
    "content": "IN THE COURT OF ...",
    "wordCount": 1450,
    "citationCount": 4,
    "createdAt": "2026-03-02T12:05:00.000Z"
  },
  "timestamp": "2026-03-02T12:05:01.000Z"
}
```

---

## 5. Translation

- **Endpoint**: `POST /translate`
- **Auth**: **required**
- **Description**: Translate documents or generated drafts while preserving legal terminology.

### Request

```json
{
  "documentId": "doc_123",
  "targetLanguage": "hi"
}
```

- `targetLanguage`: ISO 639‑1 code (e.g., `"hi"`, `"en"`, `"mr"`, `"ta"`, `"te"`, `"bn"`)

### Successful Response

```json
{
  "success": true,
  "data": {
    "translationId": "tr_001",
    "sourceDocumentId": "doc_123",
    "sourceLanguage": "en",
    "targetLanguage": "hi",
    "content": "अनुरोधक इस माननीय न्यायालय के समक्ष...",
    "createdAt": "2026-03-02T12:10:00.000Z"
  },
  "timestamp": "2026-03-02T12:10:01.000Z"
}
```

---

## Rate Limiting and Quotas

- Per‑user rate limits are enforced via API Gateway usage plans (exact numbers TBD).
- Heavy operations (bulk contradiction analysis, large uploads) may return `429 TOO_MANY_REQUESTS` if abused.

---

## Versioning and Backwards Compatibility

- Breaking changes will be rolled out behind new route prefixes (e.g., `/v2/...`).
- Existing clients should pin to a specific versioned base URL whenever possible.

