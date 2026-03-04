# Task 2D.1: Upload Legal Databases to S3 - Guide

## Overview
This guide helps you prepare and upload legal databases (IPC, BNS, case law) to S3 for Bedrock Knowledge Base integration.

## Prerequisites
- AWS CLI configured with credentials
- AWS credits activated
- Legal documents in PDF or text format

## Step 1: Prepare Legal Data Directory

Create the following directory structure:

```
server/legal-data/
├── ipc/
│   ├── section-1.pdf
│   ├── section-2.pdf
│   └── ...
├── bns/
│   ├── section-1.pdf
│   ├── section-2.pdf
│   └── ...
└── case-law/
    ├── supreme-court/
    │   ├── case-1.pdf
    │   └── case-2.pdf
    └── high-court/
        ├── case-1.pdf
        └── case-2.pdf
```

## Step 2: Create S3 Bucket

Run the setup script:

**Windows:**
```cmd
cd server\scripts
setup-s3-legal-bucket.bat
```

**Linux/Mac:**
```bash
cd server/scripts
chmod +x setup-s3-legal-bucket.sh
./setup-s3-legal-bucket.sh
```

This creates:
- S3 bucket: `nyaya-legal-databases`
- Encryption enabled (AES256)
- Versioning enabled
- Public access blocked
- Folder structure: `ipc/`, `bns/`, `case-law/`

## Step 3: Upload Legal Documents

**Windows:**
```cmd
cd server\scripts
upload-legal-data.bat ..\legal-data
```

**Linux/Mac:**
```bash
cd server/scripts
chmod +x upload-legal-data.sh
./upload-legal-data.sh ../legal-data
```

## Step 4: Verify Upload

```bash
# List all uploaded files
aws s3 ls s3://nyaya-legal-databases/ --recursive --human-readable

# Check IPC files
aws s3 ls s3://nyaya-legal-databases/ipc/

# Check BNS files
aws s3 ls s3://nyaya-legal-databases/bns/

# Check case law files
aws s3 ls s3://nyaya-legal-databases/case-law/
```

## Alternative: Manual Upload via AWS Console

1. Go to AWS S3 Console
2. Create bucket: `nyaya-legal-databases`
3. Enable encryption and versioning
4. Create folders: `ipc/`, `bns/`, `case-law/`
5. Upload files to respective folders

## Alternative: Direct AWS CLI Commands

```bash
# Create bucket
aws s3 mb s3://nyaya-legal-databases --region ap-south-1

# Upload IPC
aws s3 sync ./legal-data/ipc/ s3://nyaya-legal-databases/ipc/

# Upload BNS
aws s3 sync ./legal-data/bns/ s3://nyaya-legal-databases/bns/

# Upload case law
aws s3 sync ./legal-data/case-law/ s3://nyaya-legal-databases/case-law/
```

## Supported File Formats

Bedrock Knowledge Base supports:
- PDF (.pdf)
- Text (.txt)
- Markdown (.md)
- HTML (.html)
- Word (.doc, .docx)

## Recommended File Organization

### IPC Statutes
```
ipc/
├── chapter-1-introduction.pdf
├── chapter-2-general-explanations.pdf
├── sections-1-52A.pdf
├── sections-53-75.pdf
└── ...
```

### BNS Statutes
```
bns/
├── chapter-1.pdf
├── chapter-2.pdf
└── ...
```

### Case Law
```
case-law/
├── supreme-court/
│   ├── criminal/
│   │   ├── 2023-case-1.pdf
│   │   └── 2023-case-2.pdf
│   └── civil/
└── high-court/
    ├── delhi/
    ├── bombay/
    └── ...
```

## File Naming Best Practices

1. Use descriptive names: `ipc-section-302-murder.pdf`
2. Include metadata in filename: `sc-2023-criminal-appeal-1234.pdf`
3. Avoid special characters: Use hyphens instead of spaces
4. Use lowercase for consistency

## Metadata Tagging

The upload scripts automatically add metadata:
- IPC files: `category=statute, law=IPC`
- BNS files: `category=statute, law=BNS`
- Case law: `category=case-law`

## Cost Estimation

S3 Storage costs (ap-south-1):
- Standard storage: $0.023 per GB/month
- Estimated for 10GB legal data: ~$0.23/month

## Troubleshooting

### Error: Bucket already exists
```bash
# Use existing bucket or choose different name
export BUCKET_NAME="nyaya-legal-databases-$(date +%s)"
```

### Error: Access Denied
```bash
# Check AWS credentials
aws sts get-caller-identity

# Verify IAM permissions for S3
```

### Large file uploads timing out
```bash
# Use multipart upload for files > 100MB
aws configure set default.s3.multipart_threshold 64MB
```

## Next Steps

After uploading to S3, proceed with:
- **Task 2D.2**: Create Bedrock Knowledge Bases
- Configure data sources pointing to S3 folders
- Start ingestion jobs

## Status: Ready to Execute

Run the scripts when you have:
1. ✅ AWS CLI configured
2. ✅ AWS credits activated
3. ✅ Legal documents prepared in `legal-data/` directory

---

**Note**: If you don't have legal documents yet, you can:
1. Download IPC/BNS from government websites
2. Use sample legal documents for testing
3. Proceed with Task 2D.2 setup and add documents later
