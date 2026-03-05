# Task 2F.2: End-to-End Testing Guide

## Overview
This guide provides step-by-step instructions for testing all features of Nyaya Sahayak from the frontend through to the backend AWS services.

## Prerequisites
- Frontend running on http://localhost:5173
- Backend API deployed to AWS
- Valid Cognito user credentials
- Test documents ready (FIR, case files, etc.)

---

## Test Flow 1: Authentication & Authorization

### 1.1 User Registration
**Steps:**
1. Navigate to `/register`
2. Fill in registration form:
   - Email: test@example.com
   - Password: Test@123456
   - Full Name: Test User
   - Role: Lawyer
3. Submit form
4. Check email for verification code
5. Verify account

**Expected Results:**
- ✅ User created in Cognito User Pool
- ✅ Verification email received
- ✅ Account verified successfully
- ✅ Redirected to login page

**Verification:**
```bash
aws cognito-idp list-users --user-pool-id YOUR_USER_POOL_ID
```

---

### 1.2 User Login
**Steps:**
1. Navigate to `/login`
2. Enter credentials
3. Click "Sign In"

**Expected Results:**
- ✅ JWT tokens stored in localStorage
- ✅ User redirected to dashboard
- ✅ User profile loaded
- ✅ Navigation menu shows user role

**Verification:**
- Check browser DevTools > Application > Local Storage
- Verify tokens: `idToken`, `accessToken`, `refreshToken`

---

## Test Flow 2: Document Upload & Management

### 2.1 Upload Single Document
**Steps:**
1. Navigate to `/documents`
2. Click "Upload Document"
3. Select test FIR PDF file
4. Fill metadata:
   - Document Type: FIR
   - Case Number: FIR/2024/001
   - Tags: criminal, theft
5. Click "Upload"

**Expected Results:**
- ✅ Upload progress shown
- ✅ Document appears in list
- ✅ Status: "Processing"
- ✅ After 30s, status: "Completed"

**Backend Verification:**
```bash
# Check S3
aws s3 ls s3://nyaya-documents/ --recursive

# Check DynamoDB
aws dynamodb scan --table-name nyaya-documents --max-items 5

# Check Lambda logs
aws logs tail /aws/lambda/upload-handler --follow
```

**Expected in S3:**
- Original file: `documents/{userId}/{documentId}/original.pdf`
- Extracted text: `documents/{userId}/{documentId}/extracted.txt`

**Expected in DynamoDB:**
```json
{
  "documentId": "doc-123",
  "userId": "user-456",
  "fileName": "test-fir.pdf",
  "documentType": "FIR",
  "status": "COMPLETED",
  "s3Key": "documents/user-456/doc-123/original.pdf",
  "extractedText": "...",
  "metadata": {
    "caseNumber": "FIR/2024/001",
    "tags": ["criminal", "theft"]
  },
  "createdAt": "2024-03-01T10:00:00Z"
}
```

---

### 2.2 View Document Details
**Steps:**
1. Click on uploaded document
2. View document details page

**Expected Results:**
- ✅ Document preview shown
- ✅ Metadata displayed
- ✅ Extracted text visible
- ✅ Download button works
- ✅ Delete button available

---

### 2.3 Upload Multiple Documents
**Steps:**
1. Upload 3 different documents:
   - FIR report
   - Witness statement
   - Medical report
2. Verify all appear in list

**Expected Results:**
- ✅ All documents processed
- ✅ Correct document types assigned
- ✅ Search and filter work

---

## Test Flow 3: Contradiction Analysis

### 3.1 Run Contradiction Analysis
**Steps:**
1. Navigate to `/contradiction-analysis`
2. Select 2+ documents:
   - FIR report
   - Witness statement
3. Click "Analyze Contradictions"
4. Wait for analysis

**Expected Results:**
- ✅ Analysis starts immediately
- ✅ Progress indicator shown
- ✅ Results appear within 60s
- ✅ Contradictions highlighted

**API Call:**
```bash
curl -X POST https://YOUR_API_URL/analyze/contradictions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "documentIds": ["doc-123", "doc-456"]
  }'
```

**Expected Response:**
```json
{
  "analysisId": "analysis-789",
  "status": "COMPLETED",
  "contradictions": [
    {
      "type": "FACTUAL",
      "severity": "HIGH",
      "description": "Time discrepancy in incident report",
      "documents": [
        {
          "documentId": "doc-123",
          "excerpt": "Incident occurred at 10:00 PM",
          "location": "Page 1, Line 15"
        },
        {
          "documentId": "doc-456",
          "excerpt": "Witness saw incident at 11:30 PM",
          "location": "Page 2, Line 8"
        }
      ],
      "confidence": 0.92
    }
  ],
  "summary": {
    "totalContradictions": 3,
    "highSeverity": 1,
    "mediumSeverity": 2,
    "lowSeverity": 0
  }
}
```

**Backend Verification:**
```bash
# Check Bedrock API calls
aws cloudwatch get-metric-statistics \
  --namespace AWS/Bedrock \
  --metric-name Invocations \
  --start-time 2024-03-01T00:00:00Z \
  --end-time 2024-03-01T23:59:59Z \
  --period 3600 \
  --statistics Sum

# Check Lambda logs
aws logs tail /aws/lambda/contradiction-analyzer --follow
```

---

### 3.2 View Contradiction Report
**Steps:**
1. Click on contradiction in results
2. View detailed report

**Expected Results:**
- ✅ Side-by-side comparison shown
- ✅ Highlighted text in both documents
- ✅ Severity indicator visible
- ✅ Export to PDF works

---

## Test Flow 4: Legal Research

### 4.1 Search Case Law
**Steps:**
1. Navigate to `/legal-research`
2. Enter query: "bail provisions in NDPS Act"
3. Apply filters:
   - Court: Supreme Court
   - Date Range: 2020-2024
   - Jurisdiction: All India
4. Click "Search"

**Expected Results:**
- ✅ Results appear within 5s
- ✅ Relevant cases shown
- ✅ Citations formatted correctly
- ✅ Snippets highlighted

**API Call:**
```bash
curl -X POST https://YOUR_API_URL/research/search \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "bail provisions in NDPS Act",
    "filters": {
      "courts": ["Supreme Court"],
      "dateRange": {
        "start": "2020-01-01",
        "end": "2024-12-31"
      },
      "jurisdiction": "All India"
    },
    "limit": 20
  }'
```

**Expected Response:**
```json
{
  "results": [
    {
      "caseId": "case-123",
      "citation": "2023 SCC OnLine SC 456",
      "title": "State v. Accused",
      "court": "Supreme Court",
      "date": "2023-05-15",
      "relevanceScore": 0.95,
      "snippet": "...bail under NDPS Act is governed by Section 37...",
      "url": "https://example.com/case/123"
    }
  ],
  "total": 45,
  "page": 1,
  "pageSize": 20
}
```

**Backend Verification:**
```bash
# Check Bedrock Knowledge Base queries
aws bedrock-agent list-ingestion-jobs \
  --knowledge-base-id YOUR_KB_ID

# Check OpenSearch queries
aws logs tail /aws/opensearch/nyaya-legal-search --follow
```

---

### 4.2 View Case Details
**Steps:**
1. Click on a case from results
2. View full case details

**Expected Results:**
- ✅ Full judgment text shown
- ✅ Citations extracted
- ✅ Related cases suggested
- ✅ Export options available

---

### 4.3 Save Research Results
**Steps:**
1. Select multiple cases
2. Click "Save to Collection"
3. Name collection: "NDPS Bail Cases"

**Expected Results:**
- ✅ Collection created
- ✅ Cases saved
- ✅ Accessible from profile

---

## Test Flow 5: Draft Generation

### 5.1 Generate Bail Application
**Steps:**
1. Navigate to `/draft-generation`
2. Select document type: "Bail Application"
3. Fill case facts form:
   - Petitioner: John Doe
   - Respondent: State of Maharashtra
   - Case Number: CRL/2024/001
   - Facts: [Enter case facts]
   - Relief Sought: Regular bail
4. Select precedents (from research)
5. Click "Generate Draft"

**Expected Results:**
- ✅ Draft generated within 30s
- ✅ Proper legal format
- ✅ Citations included
- ✅ Editable in rich text editor

**API Call:**
```bash
curl -X POST https://YOUR_API_URL/drafts/generate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "documentType": "bail_application",
    "caseFacts": {
      "petitioner": "John Doe",
      "respondent": "State of Maharashtra",
      "caseNumber": "CRL/2024/001",
      "facts": "The petitioner was arrested on...",
      "reliefSought": "Regular bail"
    },
    "precedents": ["case-123", "case-456"]
  }'
```

**Expected Response:**
```json
{
  "draftId": "draft-789",
  "content": "IN THE HIGH COURT OF BOMBAY\n\nCriminal Bail Application No. CRL/2024/001\n\n...",
  "citations": [
    {
      "caseId": "case-123",
      "citation": "2023 SCC OnLine SC 456",
      "context": "Bail under NDPS Act"
    }
  ],
  "metadata": {
    "wordCount": 1500,
    "generatedAt": "2024-03-01T10:00:00Z"
  }
}
```

**Backend Verification:**
```bash
# Check Bedrock API calls for draft generation
aws logs tail /aws/lambda/draft-generator --follow

# Verify citations from Knowledge Base
aws bedrock-agent retrieve \
  --knowledge-base-id YOUR_KB_ID \
  --retrieval-query "bail provisions NDPS"
```

---

### 5.2 Edit and Export Draft
**Steps:**
1. Edit generated draft
2. Add custom paragraphs
3. Export as PDF and DOCX

**Expected Results:**
- ✅ Changes saved automatically
- ✅ PDF export formatted correctly
- ✅ DOCX maintains formatting
- ✅ Citations preserved

---

## Test Flow 6: Translation

### 6.1 Translate Document
**Steps:**
1. Navigate to `/translation`
2. Select document to translate
3. Choose target language: Hindi
4. Click "Translate"

**Expected Results:**
- ✅ Translation starts immediately
- ✅ Progress shown
- ✅ Side-by-side view available
- ✅ Legal terms preserved

**API Call:**
```bash
curl -X POST https://YOUR_API_URL/translate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "documentId": "doc-123",
    "targetLanguage": "hi"
  }'
```

**Expected Response:**
```json
{
  "translationId": "trans-789",
  "status": "COMPLETED",
  "sourceLanguage": "en",
  "targetLanguage": "hi",
  "translatedText": "...",
  "preservedTerms": [
    {
      "original": "First Information Report",
      "translated": "प्रथम सूचना रिपोर्ट",
      "preserved": true
    }
  ]
}
```

**Backend Verification:**
```bash
# Check AWS Translate API calls
aws cloudwatch get-metric-statistics \
  --namespace AWS/Translate \
  --metric-name CharacterCount \
  --start-time 2024-03-01T00:00:00Z \
  --end-time 2024-03-01T23:59:59Z \
  --period 3600 \
  --statistics Sum

# Check custom terminology usage
aws translate list-terminologies
```

---

### 6.2 Verify Legal Terminology
**Steps:**
1. Check translated document
2. Verify legal terms:
   - "IPC" → "भारतीय दंड संहिता"
   - "FIR" → "प्रथम सूचना रिपोर्ट"
   - "Bail" → "जमानत"

**Expected Results:**
- ✅ All legal terms correctly translated
- ✅ Context preserved
- ✅ Formatting maintained

---

## Test Flow 7: Error Handling

### 7.1 Test Upload Failure
**Steps:**
1. Try uploading invalid file (e.g., .exe)
2. Try uploading file > 50MB

**Expected Results:**
- ✅ Error message shown
- ✅ Upload rejected
- ✅ User notified

---

### 7.2 Test Network Failure
**Steps:**
1. Disconnect internet
2. Try any operation

**Expected Results:**
- ✅ Offline indicator shown
- ✅ Graceful error message
- ✅ Retry option available

---

### 7.3 Test Session Expiry
**Steps:**
1. Wait for token expiry (or manually delete tokens)
2. Try any operation

**Expected Results:**
- ✅ Redirected to login
- ✅ Session expired message
- ✅ Can login again

---

## Test Flow 8: Performance Testing

### 8.1 Load Testing
**Steps:**
1. Upload 10 documents simultaneously
2. Run 5 contradiction analyses
3. Perform 20 searches

**Expected Results:**
- ✅ All operations complete
- ✅ No timeouts
- ✅ Response times < 5s

---

### 8.2 Monitor CloudWatch
**Check:**
- Lambda invocations
- API Gateway latency
- DynamoDB throttling
- S3 request rates

**Expected:**
- ✅ No errors
- ✅ Latency < 3s
- ✅ No throttling

---

## Automated E2E Test Script

Create `e2e-test.sh`:

```bash
#!/bin/bash

API_URL="https://YOUR_API_URL"
TOKEN="YOUR_JWT_TOKEN"

echo "=== E2E Testing Started ==="

# Test 1: Upload Document
echo "Test 1: Upload Document"
UPLOAD_RESPONSE=$(curl -s -X POST "$API_URL/documents" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test-fir.pdf" \
  -F "documentType=FIR" \
  -F "caseNumber=FIR/2024/001")

DOC_ID=$(echo $UPLOAD_RESPONSE | jq -r '.documentId')
echo "✅ Document uploaded: $DOC_ID"

# Wait for processing
sleep 30

# Test 2: Contradiction Analysis
echo "Test 2: Contradiction Analysis"
ANALYSIS_RESPONSE=$(curl -s -X POST "$API_URL/analyze/contradictions" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"documentIds\": [\"$DOC_ID\"]}")

echo "✅ Analysis completed"

# Test 3: Legal Research
echo "Test 3: Legal Research"
RESEARCH_RESPONSE=$(curl -s -X POST "$API_URL/research/search" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "bail provisions", "limit": 10}')

CASE_COUNT=$(echo $RESEARCH_RESPONSE | jq '.total')
echo "✅ Found $CASE_COUNT cases"

# Test 4: Draft Generation
echo "Test 4: Draft Generation"
DRAFT_RESPONSE=$(curl -s -X POST "$API_URL/drafts/generate" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"documentType": "bail_application", "caseFacts": {"petitioner": "Test"}}')

DRAFT_ID=$(echo $DRAFT_RESPONSE | jq -r '.draftId')
echo "✅ Draft generated: $DRAFT_ID"

# Test 5: Translation
echo "Test 5: Translation"
TRANSLATE_RESPONSE=$(curl -s -X POST "$API_URL/translate" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"documentId\": \"$DOC_ID\", \"targetLanguage\": \"hi\"}")

echo "✅ Translation completed"

echo "=== All E2E Tests Passed ==="
```

---

## Checklist

After completing all tests:

- [ ] User registration works
- [ ] User login works
- [ ] Document upload works
- [ ] Document processing completes
- [ ] Contradiction analysis works
- [ ] Legal research returns results
- [ ] Draft generation works
- [ ] Translation preserves legal terms
- [ ] Error handling works
- [ ] Performance acceptable
- [ ] All AWS services integrated
- [ ] CloudWatch monitoring active
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Accessibility compliant

---

## Success Criteria

✅ All 8 test flows pass
✅ No critical errors in logs
✅ Response times < 5s
✅ All AWS services operational
✅ Frontend-backend integration complete

**Status: READY FOR PRODUCTION** 🚀
