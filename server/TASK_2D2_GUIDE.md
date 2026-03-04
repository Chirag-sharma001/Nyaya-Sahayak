# Task 2D.2: Create Bedrock Knowledge Bases - Guide

## Overview
Create three Bedrock Knowledge Bases for IPC, BNS, and case law documents uploaded to S3.

## Prerequisites
- ✅ Legal documents uploaded to S3 (Task 2D.1 completed)
- ✅ OpenSearch Serverless collection deployed (from CDK stack)
- ✅ AWS Bedrock access enabled in us-east-1

## Method 1: AWS Console (Recommended - Easiest)

### Step 1: Get OpenSearch Collection ARN

```cmd
aws opensearchserverless list-collections --region ap-south-1
```

Copy the collection ARN (format: `arn:aws:aoss:ap-south-1:ACCOUNT:collection/ID`)

### Step 2: Create Knowledge Base for IPC

1. Go to: https://console.aws.amazon.com/bedrock/
2. Navigate to: **Knowledge bases** → **Create knowledge base**
3. Fill in:
   - **Name**: `IPC-Statutes`
   - **Description**: `Indian Penal Code statutes and sections`
   - **IAM Role**: Create new role (auto-generated)
4. Click **Next**
5. **Data source**:
   - **Name**: `IPC-S3-Source`
   - **S3 URI**: `s3://nyaya-legal-databases/ipc/`
6. Click **Next**
7. **Embeddings model**: `Titan Embeddings G1 - Text`
8. **Vector database**: Select your OpenSearch collection
9. **Index name**: `ipc-index`
10. Click **Next** → **Create knowledge base**

### Step 3: Create Knowledge Base for BNS

Repeat Step 2 with:
- **Name**: `BNS-Statutes`
- **S3 URI**: `s3://nyaya-legal-databases/bns/`
- **Index name**: `bns-index`

### Step 4: Create Knowledge Base for Case Law

Repeat Step 2 with:
- **Name**: `Case-Law`
- **S3 URI**: `s3://nyaya-legal-databases/case-law/`
- **Index name**: `case-law-index`

### Step 5: Start Ingestion Jobs

For each Knowledge Base:
1. Select the Knowledge Base
2. Go to **Data sources** tab
3. Click **Sync** button
4. Wait for ingestion to complete (may take 10-30 minutes)

## Method 2: AWS CLI

### Step 1: Create IAM Role

```cmd
aws iam create-role --role-name NyayaBedrockKBRole --assume-role-policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"bedrock.amazonaws.com\"},\"Action\":\"sts:AssumeRole\"}]}"
```

### Step 2: Attach Policies

```cmd
aws iam attach-role-policy --role-name NyayaBedrockKBRole --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess

aws iam attach-role-policy --role-name NyayaBedrockKBRole --policy-arn arn:aws:iam::aws:policy/AmazonOpenSearchServiceFullAccess
```

### Step 3: Create Knowledge Bases

Get your account ID and OpenSearch ARN:
```cmd
aws sts get-caller-identity --query Account --output text
aws opensearchserverless list-collections --region ap-south-1
```

Create IPC Knowledge Base:
```cmd
aws bedrock-agent create-knowledge-base ^
  --name "IPC-Statutes" ^
  --role-arn "arn:aws:iam::ACCOUNT_ID:role/NyayaBedrockKBRole" ^
  --knowledge-base-configuration "{\"type\":\"VECTOR\",\"vectorKnowledgeBaseConfiguration\":{\"embeddingModelArn\":\"arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v1\"}}" ^
  --storage-configuration "{\"type\":\"OPENSEARCH_SERVERLESS\",\"opensearchServerlessConfiguration\":{\"collectionArn\":\"YOUR_OPENSEARCH_ARN\",\"vectorIndexName\":\"ipc-index\",\"fieldMapping\":{\"vectorField\":\"embedding\",\"textField\":\"text\",\"metadataField\":\"metadata\"}}}" ^
  --region us-east-1
```

Save the `knowledgeBaseId` from output.

### Step 4: Create Data Sources

```cmd
aws bedrock-agent create-data-source ^
  --knowledge-base-id "KB_ID_FROM_PREVIOUS_STEP" ^
  --name "IPC-S3-Source" ^
  --data-source-configuration "{\"type\":\"S3\",\"s3Configuration\":{\"bucketArn\":\"arn:aws:s3:::nyaya-legal-databases\",\"inclusionPrefixes\":[\"ipc/\"]}}" ^
  --region us-east-1
```

### Step 5: Start Ingestion

```cmd
aws bedrock-agent start-ingestion-job ^
  --knowledge-base-id "YOUR_KB_ID" ^
  --data-source-id "YOUR_DS_ID" ^
  --region us-east-1
```

Repeat for BNS and Case Law.

## Method 3: CDK (Infrastructure as Code)

Add to your CDK stack:

```typescript
import * as bedrock from 'aws-cdk-lib/aws-bedrock';

// Create Knowledge Base
const ipcKB = new bedrock.CfnKnowledgeBase(this, 'IPCKnowledgeBase', {
  name: 'IPC-Statutes',
  roleArn: kbRole.roleArn,
  knowledgeBaseConfiguration: {
    type: 'VECTOR',
    vectorKnowledgeBaseConfiguration: {
      embeddingModelArn: 'arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v1',
    },
  },
  storageConfiguration: {
    type: 'OPENSEARCH_SERVERLESS',
    opensearchServerlessConfiguration: {
      collectionArn: opensearchCollection.attrArn,
      vectorIndexName: 'ipc-index',
      fieldMapping: {
        vectorField: 'embedding',
        textField: 'text',
        metadataField: 'metadata',
      },
    },
  },
});

// Create Data Source
new bedrock.CfnDataSource(this, 'IPCDataSource', {
  knowledgeBaseId: ipcKB.attrKnowledgeBaseId,
  name: 'IPC-S3-Source',
  dataSourceConfiguration: {
    type: 'S3',
    s3Configuration: {
      bucketArn: documentBucket.bucketArn,
      inclusionPrefixes: ['ipc/'],
    },
  },
});
```

## Verification

### Check Knowledge Bases Created

```cmd
aws bedrock-agent list-knowledge-bases --region us-east-1
```

### Check Data Sources

```cmd
aws bedrock-agent list-data-sources --knowledge-base-id YOUR_KB_ID --region us-east-1
```

### Check Ingestion Status

```cmd
aws bedrock-agent list-ingestion-jobs --knowledge-base-id YOUR_KB_ID --data-source-id YOUR_DS_ID --region us-east-1
```

### Test Knowledge Base Query

```cmd
aws bedrock-agent-runtime retrieve ^
  --knowledge-base-id YOUR_KB_ID ^
  --retrieval-query "{\"text\":\"What is Section 302 IPC?\"}" ^
  --region us-east-1
```

## Expected Results

After successful setup:
- ✅ 3 Knowledge Bases created (IPC, BNS, Case Law)
- ✅ 3 Data sources configured
- ✅ Ingestion jobs completed
- ✅ Documents indexed and searchable
- ✅ Vector embeddings generated

## Troubleshooting

### Error: Access Denied
```cmd
# Check Bedrock model access
aws bedrock list-foundation-models --region us-east-1

# Request model access in console if needed
```

### Error: OpenSearch collection not found
```cmd
# Verify collection exists
aws opensearchserverless list-collections --region ap-south-1

# Deploy OpenSearch from CDK if missing
cd packages/infrastructure
npx cdk deploy NyayaAIStack
```

### Ingestion job failed
- Check S3 bucket permissions
- Verify file formats (PDF, TXT, MD, HTML, DOC, DOCX)
- Check CloudWatch logs for errors

## Cost Estimation

**Bedrock Knowledge Base**:
- Ingestion: $0.10 per 1000 documents
- Storage: $0.10 per GB/month
- Queries: $0.002 per query

**Estimated for 1000 documents**:
- One-time ingestion: ~$0.10
- Monthly storage (1GB): ~$0.10
- 10,000 queries/month: ~$20

Total: ~$20-25/month (covered by AWS credits)

## Save Knowledge Base IDs

After creation, save the IDs to environment variables:

```cmd
set KB_IPC_ID=YOUR_IPC_KB_ID
set KB_BNS_ID=YOUR_BNS_KB_ID
set KB_CASE_LAW_ID=YOUR_CASE_LAW_KB_ID
```

Update Lambda environment variables:
```cmd
aws lambda update-function-configuration ^
  --function-name search-handler ^
  --environment "Variables={KNOWLEDGE_BASE_ID=%KB_IPC_ID%}" ^
  --region ap-south-1
```

## Next Steps (Stage 2E)

After Knowledge Bases are ready:
- **Task 2E.1**: Test Document Upload Pipeline
- **Task 2E.2**: Test Contradiction Detection
- **Task 2E.3**: Test Legal Research
- **Task 2E.4**: Test Draft Generation
- **Task 2E.5**: Test Translation

## Status

- [ ] OpenSearch collection ARN obtained
- [ ] IPC Knowledge Base created
- [ ] BNS Knowledge Base created
- [ ] Case Law Knowledge Base created
- [ ] Data sources configured
- [ ] Ingestion jobs started
- [ ] Ingestion jobs completed
- [ ] Knowledge Bases tested
- [ ] Lambda environment variables updated

---

**Recommendation**: Use AWS Console (Method 1) for first-time setup. It's the most straightforward and provides visual feedback.
