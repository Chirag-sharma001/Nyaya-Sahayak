# URGENT FIX: Document Upload & List Issues

## Problems Identified
1. ❌ Documents not showing in list (DynamoDB region mismatch)
2. ❌ Upload handler doesn't handle actual file upload
3. ❌ No list-documents endpoint

## ✅ Fixes Applied

### 1. Fixed DynamoDB Region
- `upload-handler/index.ts`: Changed region from `us-east-1` to `ap-south-1`
- `textract-processor/index.ts`: Changed region from `us-east-1` to `ap-south-1`

### 2. Created New Handlers
- `get-upload-url/index.ts`: Generates presigned S3 URLs
- `list-documents/index.ts`: Lists all uploaded documents

## 🚀 Deploy Now

```cmd
cd server\packages\lambda-functions\document-processor
npm run build

cd ..\..\infrastructure
npx cdk deploy NyayaComputeStack
```

## 🔍 Verify Current State

### Check what's in DynamoDB:
```cmd
aws dynamodb scan --table-name nyaya-documents-table --region ap-south-1 --max-items 10
```

### Check S3 uploads:
```cmd
aws s3 ls s3://nyaya-documents-bucket/ --recursive
```

## ⚡ Quick Test (After Deploy)

### 1. Get Upload URL:
```cmd
curl -X POST https://YOUR_API/documents/upload-url ^
  -H "Content-Type: application/json" ^
  -d "{\"fileName\":\"test.pdf\",\"fileSize\":1024}"
```

### 2. Upload File:
```cmd
curl -X PUT "PRESIGNED_URL_FROM_STEP1" --upload-file test.pdf
```

### 3. List Documents:
```cmd
curl https://YOUR_API/documents
```

### 4. Test Contradiction Analysis:
```cmd
curl -X POST https://YOUR_API/analyze/contradictions ^
  -H "Content-Type: application/json" ^
  -d "{\"documentIds\":[\"doc-id-1\",\"doc-id-2\"]}"
```

## 📊 What Changed

| File | Change | Reason |
|------|--------|--------|
| upload-handler/index.ts | Region: us-east-1 → ap-south-1 | Match deployment region |
| textract-processor/index.ts | Region: us-east-1 → ap-south-1 | Match deployment region |
| get-upload-url/index.ts | NEW | Generate presigned URLs |
| list-documents/index.ts | NEW | List uploaded documents |

## 🎯 Next Steps

1. **Deploy the fixes** (run commands above)
2. **Update API Gateway** to add new endpoints:
   - `POST /documents/upload-url`
   - `GET /documents`
3. **Update frontend** to use new upload flow:
   - Call `/upload-url` first
   - Upload to S3 with presigned URL
   - Poll `/documents` to show list

## 💡 Why This Happened

The original upload handler expected files to already be in S3 (triggered by S3 events), but your frontend was calling it directly via API Gateway. The proper flow is:

**Old (broken)**: Frontend → API → Upload Handler → ❌

**New (fixed)**: Frontend → Get URL → Upload to S3 → S3 Event → Textract → ✅

## Status: Ready to Deploy

Run the deploy commands and test!
