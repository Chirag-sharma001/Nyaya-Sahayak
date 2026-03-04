# Debug Document Upload Issue

## Problem Statement
Document upload from frontend is failing. Need to systematically identify the failure point in the upload flow.

## Upload Flow Checklist

### 1. Frontend - Token Extraction
- [ ] Verify Cognito idToken is correctly extracted from localStorage
- [ ] Check token format and expiration
- [ ] Confirm token is being passed in Authorization header

**Debug Command:**
```javascript
// In browser console
const token = localStorage.getItem('CORSRules.39fj96gcstctud6vqve65ad4l0.idToken');
console.log('Token:', token);
console.log('Token valid:', token && token.length > 0);
```

### 2. API Call - Get Presigned URL
- [ ] Verify `/documents/upload-url` endpoint is being called
- [ ] Check request headers include Authorization token
- [ ] Confirm response contains valid presigned URL
- [ ] Verify response includes s3Key and documentId

**Debug Steps:**
1. Open Network tab in DevTools
2. Attempt upload
3. Find POST request to `/documents/upload-url`
4. Check Response tab for presigned URL
5. Verify URL format: `https://bucket-name.s3.amazonaws.com/...?X-Amz-Signature=...`

### 3. Lambda - GetUploadUrl Handler
- [ ] Check CloudWatch logs: `/aws/lambda/NyayaComputeStack-GetUploadUrl9DDEF208-CeRJDZ4n0z76`
- [ ] Verify Lambda receives request with Authorization header
- [ ] Confirm DynamoDB write succeeds (document metadata saved)
- [ ] Check presigned URL generation completes without errors

**Log Pattern to Search:**
```
START RequestId
Received event
Generated presigned URL
Saved to DynamoDB
END RequestId
```

### 4. S3 - CORS Configuration
- [ ] Verify CORS rules are applied to bucket
- [ ] Check allowed origins include frontend URL (localhost:5173 or production domain)
- [ ] Confirm allowed methods include PUT
- [ ] Verify allowed headers include Authorization

**Verify CORS:**
```bash
aws s3api get-bucket-cors --bucket nyayastoragestack-documentbucketae41e5a9-jbhlvbzctn5r --region us-east-1
```

### 5. S3 - PUT Request
- [ ] Verify presigned URL is valid (not expired)
- [ ] Check PUT request is being sent to correct S3 URL
- [ ] Confirm request includes file content
- [ ] Look for CORS error in browser console

**Debug in Network Tab:**
1. Find PUT request to S3 URL
2. Check Response Headers for `Access-Control-Allow-Origin`
3. If missing, CORS is not configured
4. Check Status code (should be 200 for success)

### 6. Frontend - Upload Completion
- [ ] Verify success callback is triggered
- [ ] Check document appears in list
- [ ] Confirm status is updated from "pending" to "completed"

## Common Failure Points

### CORS Error
**Symptom:** "Access to fetch at S3 URL has been blocked by CORS policy"
**Solution:** Apply CORS configuration to S3 bucket

### Invalid Token
**Symptom:** 401 Unauthorized from `/documents/upload-url`
**Solution:** Verify token extraction and localStorage key

### Presigned URL Expired
**Symptom:** 403 Forbidden when uploading to S3
**Solution:** Reduce time between URL generation and upload, or increase URL expiration time

### DynamoDB Write Failed
**Symptom:** Lambda error in CloudWatch logs
**Solution:** Check IAM permissions for Lambda execution role

### File Size Limit
**Symptom:** 413 Payload Too Large
**Solution:** Check S3 bucket limits and Lambda timeout settings

## Step-by-Step Debug Process

1. **Open DevTools** (F12)
2. **Go to Network tab**
3. **Attempt document upload**
4. **Check each request:**
   - POST `/documents/upload-url` → Response should have presigned URL
   - PUT to S3 URL → Response should be 200 OK
5. **Check Console tab** for CORS or other errors
6. **Check CloudWatch logs** for Lambda errors
7. **Verify S3 CORS** with AWS CLI command above

## Files to Check

- Frontend: `client/src/shared/components/ui/DocumentUpload/DocumentUpload.tsx`
- Lambda: `server/packages/lambda-functions/document-processor/get-upload-url-py/lambda_function.py`
- Infrastructure: `server/packages/infrastructure/lib/storage-stack.ts` (S3 CORS config)

## Next Steps After Identifying Issue

- If CORS: Apply S3 CORS configuration
- If Token: Check localStorage key and token extraction logic
- If Lambda: Review CloudWatch logs and IAM permissions
- If S3: Verify bucket exists and is accessible
