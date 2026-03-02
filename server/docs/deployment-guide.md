## Nyaya-Sahayak Backend Deployment Guide

This guide covers how to deploy the Nyaya-Sahayak backend to AWS using CDK, and how to promote from local/testing to production.

---

## 1. Prerequisites

- **AWS account** with sufficient permissions (CDK bootstrap, CloudFormation, IAM, S3, DynamoDB, Lambda, API Gateway, Cognito, OpenSearch, Bedrock).
- **AWS credits** activated (for non‑free‑tier workloads).
- **Installed locally**:
  - Node.js 18+
  - npm 9+
  - AWS CLI v2 (`aws --version`)
  - CDK v2 (`cdk --version`)
  - Docker Desktop (for LocalStack/OpenSearch in dev)

---

## 2. Configure AWS CLI

```bash
aws configure
# AWS Access Key ID: <your-access-key>
# AWS Secret Access Key: <your-secret-key>
# Default region name: ap-south-1
# Default output format: json
```

Verify:

```bash
aws sts get-caller-identity
```

---

## 3. CDK Bootstrap

From `packages/infrastructure`:

```bash
cd packages/infrastructure
npx cdk bootstrap aws://<ACCOUNT_ID>/ap-south-1
```

This creates the CDK toolkit stack (S3 bucket, roles) required for later deployments.

---

## 4. Build Lambda Functions

From the monorepo root (`nyaya-sahayak-backend` / `server`):

```bash
npm install
cd packages/lambda-functions
npm run build
cd ../..
```

Ensure the compiled artifacts are where the CDK stacks expect them (e.g., under each Lambda package’s `dist` or `build` directory).

---

## 5. Deploy CDK Stacks

All commands below run from `packages/infrastructure`.

### 5.1 Storage Stack

```bash
cd packages/infrastructure
npx cdk deploy NyayaStorageStack
```

This creates:

- S3 bucket for documents (KMS‑encrypted, versioned)
- DynamoDB tables for documents, users, and query history
- KMS key for encryption

Save the outputs (bucket name, table names) for debugging.

### 5.2 Security Stack

```bash
npx cdk deploy NyayaSecurityStack
```

Creates:

- VPC with public/private subnets
- NAT gateway
- Security groups
- Placeholders / configuration for CloudTrail, GuardDuty, VPC Flow Logs

### 5.3 AI/ML Stack

```bash
npx cdk deploy NyayaAIStack
```

Creates:

- OpenSearch Serverless collection (or placeholders as configured)
- Outputs and IAM roles intended for Bedrock Knowledge Bases

> Note: actual Knowledge Base creation and ingestion is a separate manual step (see Phase 2 plan).

### 5.4 Compute Stack

```bash
npx cdk deploy NyayaComputeStack
```

Creates:

- All Lambda functions for:
  - Document processing
  - Contradiction analysis
  - Legal research
  - Draft generation
  - Translation
- IAM roles and policies
- S3 event notifications for upload processing

### 5.5 API Stack

```bash
npx cdk deploy NyayaAPIStack
```

Creates:

- API Gateway REST API
- Cognito User Pool and Clients
- API resources/methods and Cognito authorizer

Record the following outputs:

- **API base URL**
- **Cognito User Pool ID**
- **Cognito App Client ID**

These values are needed by the frontend and by local tools.

---

## 6. Environment Variables and Configuration

Configure the runtime settings (either via CDK, Lambda console, or parameter store). Key variables include (illustrative):

- `DOCUMENTS_TABLE`
- `USERS_TABLE`
- `QUERY_HISTORY_TABLE`
- `DOCUMENT_BUCKET`
- `OPENSEARCH_ENDPOINT`
- `OPENSEARCH_USER`
- `OPENSEARCH_PASSWORD`
- `BEDROCK_REGION` (typically `us-east-1`)

Ensure secrets (passwords, API keys) are stored in SSM Parameter Store or Secrets Manager, not in code.

---

## 7. Post‑Deployment Verification

After stacks deploy successfully:

1. **API health**  
   - Call a simple authorized endpoint (e.g., `/documents` with a small file) and verify a `200` with the expected structure.
2. **S3/DynamoDB**  
   - Use `aws s3 ls` to confirm the document bucket exists.
   - Use `aws dynamodb list-tables` to confirm tables exist.
3. **CloudWatch Logs**  
   - Check `/aws/lambda/<function-name>` log groups for cold‑start and error patterns.

---

## 8. Deployment Environments

Recommended environments:

- **dev**: points to LocalStack/OpenSearch containers; used by integration tests.
- **staging**: real AWS account, mirrors production but lower traffic.
- **prod**: production workloads; protected and monitored heavily.

Use separate CDK stacks or environments (e.g., different accounts or regions) per environment to avoid conflicts.

---

## 9. Rolling Out Changes

For code or infrastructure updates:

1. Run unit and property tests: `npm run test:unit`.
2. Spin up local services and run integration tests: `npm run docker:up` then `npm run test:integration`.
3. If all green, build Lambda packages and redeploy changed stacks with `npx cdk deploy <StackName>`.
4. Monitor CloudWatch for errors immediately after deployment.

---

## 10. Rollback Strategy

- **CDK Rollback**: If a deployment fails part‑way, CDK/CloudFormation will automatically roll back changes.
- **Manual Rollback**:
  - Redeploy the last known good stack version (using a tagged Git commit).
  - For data regressions, restore from S3 or DynamoDB backups (if enabled).

Keep infrastructure changes small and frequent so rollbacks are low‑risk.

