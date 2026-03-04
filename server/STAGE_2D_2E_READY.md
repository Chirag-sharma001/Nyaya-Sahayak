# Stage 2D & 2E: Setup Complete - Ready for Testing

## ✅ Completed Tasks

### Stage 2D: Legal Database Setup
- ✅ Task 2D.1: Legal documents uploaded to S3
- ✅ Task 2D.2: Bedrock Knowledge Bases created
- ✅ Ingestion jobs completed

### Configuration
- **S3 Bucket**: `nyaya-legal-databases`
- **OpenSearch ARN**: `arn:aws:aoss:us-east-1:185472107623:collection/5nk8178pqq1jih7l2mu1`
- **OpenSearch Endpoint**: `https://5nk8178pqq1jih7l2mu1.us-east-1.aoss.amazonaws.com`
- **Knowledge Bases**: IPC, BNS, Case Law (created)

## 🚀 Next Steps

### 1. Update Lambda Environment Variables

Run:
```cmd
cd server\scripts
update-lambda-env.bat
```

Enter your Knowledge Base IDs when prompted.

### 2. Get Knowledge Base IDs

```cmd
aws bedrock-agent list-knowledge-bases --region us-east-1 --query "knowledgeBaseSummaries[*].[name,knowledgeBaseId]" --output table
```

### 3. Test Backend Services

Run:
```cmd
cd server\scripts
test-backend.bat
```

You'll need:
- API Gateway URL
- Auth token (if using Cognito)

## 📋 Testing Checklist (Stage 2E)

### Task 2E.1: Document Upload Pipeline
```cmd
curl -X POST https://YOUR_API_URL/documents -F "file=@test.pdf"
```
**Expected**: Document uploaded, metadata saved to DynamoDB

### Task 2E.2: Contradiction Detection
```cmd
curl -X POST https://YOUR_API_URL/analyze/contradictions -H "Content-Type: application/json" -d "{\"documentIds\":[\"doc1\",\"doc2\"]}"
```
**Expected**: Contradiction report with AI analysis

### Task 2E.3: Legal Research
```cmd
curl -X POST https://YOUR_API_URL/research/search -H "Content-Type: application/json" -d "{\"query\":\"bail provisions\"}"
```
**Expected**: Relevant case law with citations

### Task 2E.4: Draft Generation
```cmd
curl -X POST https://YOUR_API_URL/drafts/generate -H "Content-Type: application/json" -d "{\"documentType\":\"bail_application\",\"caseFacts\":{}}"
```
**Expected**: Generated legal draft with citations

### Task 2E.5: Translation
```cmd
curl -X POST https://YOUR_API_URL/translate -H "Content-Type: application/json" -d "{\"text\":\"Test\",\"targetLanguage\":\"hi\"}"
```
**Expected**: Translated text in Hindi

## 🔍 Verification Commands

### Check Lambda Functions
```cmd
aws lambda list-functions --region ap-south-1 --query "Functions[?contains(FunctionName,'nyaya')].FunctionName"
```

### Check API Gateway
```cmd
aws apigateway get-rest-apis --region ap-south-1
```

### Check DynamoDB Tables
```cmd
aws dynamodb list-tables --region ap-south-1
```

### Check S3 Buckets
```cmd
aws s3 ls | findstr nyaya
```

### Test Knowledge Base Query
```cmd
aws bedrock-agent-runtime retrieve --knowledge-base-id YOUR_KB_ID --retrieval-query "{\"text\":\"What is Section 302?\"}" --region us-east-1
```

## 📊 CloudWatch Monitoring

View Lambda logs:
```cmd
aws logs tail /aws/lambda/upload-handler --follow --region ap-south-1
aws logs tail /aws/lambda/search-handler --follow --region ap-south-1
```

## 🎯 Success Criteria

- [ ] All Lambda functions have correct environment variables
- [ ] Document upload works end-to-end
- [ ] Textract extracts text from PDFs
- [ ] Embeddings generated via Bedrock
- [ ] Vectors indexed in OpenSearch
- [ ] Contradiction detection returns results
- [ ] Legal research queries Knowledge Base
- [ ] Draft generation uses Claude
- [ ] Translation works with AWS Translate
- [ ] No errors in CloudWatch logs

## 🐛 Troubleshooting

### Lambda timeout errors
```cmd
aws lambda update-function-configuration --function-name FUNCTION_NAME --timeout 300 --region ap-south-1
```

### OpenSearch connection errors
- Verify security group allows Lambda access
- Check OpenSearch collection is active
- Verify IAM permissions

### Bedrock access errors
```cmd
# Check model access
aws bedrock list-foundation-models --region us-east-1
```

### S3 access errors
- Verify Lambda execution role has S3 permissions
- Check bucket policy

## 📈 Performance Optimization

After testing, optimize:
- Lambda memory allocation
- DynamoDB capacity
- API Gateway caching
- CloudFront distribution

## 💰 Cost Monitoring

Check costs:
```cmd
aws ce get-cost-and-usage --time-period Start=2024-01-01,End=2024-01-31 --granularity MONTHLY --metrics BlendedCost
```

## 🎉 Ready for Production

Once all tests pass:
1. Update frontend API endpoints
2. Configure custom domain
3. Set up CI/CD pipeline
4. Enable monitoring alerts
5. Document API for frontend team

## Status: ⏳ READY FOR TESTING

All infrastructure deployed. Execute testing scripts to validate functionality.

**Estimated Time**: 2-3 hours for complete testing and validation.
