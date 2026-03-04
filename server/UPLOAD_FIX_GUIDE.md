# Document Upload Fix - Quick Guide

## Issues
1. Documents not appearing in uploaded documents list
2. Cannot run contradiction analysis

## Root Causes
1. Upload handler doesn't actually upload files to S3
2. No list-documents endpoint
3. DynamoDB region mismatch (using us-east-1 instead of ap-south-1)

## Quick Fixes

### Fix 1: Update DynamoDB Region in Upload Handler

```typescript
// Change in upload-handler/index.ts line 48
const dynamodb = new DynamoDBClient({ region: 'ap-south-1' }); // was us-east-1
```

### Fix 2: Add List Documents Endpoint

Created: `list-documents/index.ts`

### Fix 3: Add Presigned URL Generator

Created: `get-upload-url/index.ts`

## Deploy Fixes

```cmd
cd server\packages\lambda-functions\document-processor
npm run build

cd ..\..\infrastructure
npx cdk deploy NyayaComputeStack
```

## Alternative: Manual Fix via AWS Console

### Check DynamoDB Table
```cmd
aws dynamodb scan --table-name nyaya-documents-table --region ap-south-1
```

### Check S3 Bucket
```cmd
aws s3 ls s3://nyaya-documents/ --recursive
```

### Update Lambda Region
1. Go to Lambda console
2. Select `upload-handler`
3. Configuration → Environment variables
4. Add: `AWS_REGION=ap-south-1`

## Test Upload Flow

```cmd
# Get upload URL
curl -X POST https://API_URL/documents/upload-url -d "{\"fileName\":\"test.pdf\",\"fileSize\":1024}"

# Upload to S3 using presigned URL
curl -X PUT "PRESIGNED_URL" --upload-file test.pdf

# List documents
curl https://API_URL/documents
```

## Immediate Workaround

If you need to test contradiction analysis now:

1. Manually add test documents to DynamoDB:
```cmd
aws dynamodb put-item --table-name nyaya-documents-table --region ap-south-1 --item "{\"documentId\":{\"S\":\"doc1\"},\"fileName\":{\"S\":\"test1.pdf\"},\"status\":{\"S\":\"completed\"}}"

aws dynamodb put-item --table-name nyaya-documents-table --region ap-south-1 --item "{\"documentId\":{\"S\":\"doc2\"},\"fileName\":{\"S\":\"test2.pdf\"},\"status\":{\"S\":\"completed\"}}"
```

2. Test contradiction analysis:
```cmd
curl -X POST https://API_URL/analyze/contradictions -H "Content-Type: application/json" -d "{\"documentIds\":[\"doc1\",\"doc2\"]}"
```
