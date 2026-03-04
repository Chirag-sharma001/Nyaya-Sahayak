# Legal Data Directory

## Purpose
This directory contains legal documents for upload to S3 and Bedrock Knowledge Base.

## Structure

```
legal-data/
├── ipc/          # Indian Penal Code statutes
├── bns/          # Bharatiya Nyaya Sanhita statutes
└── case-law/     # Legal precedents and case law
```

## Instructions

1. **Add your legal documents** to the respective folders
2. **Supported formats**: PDF, TXT, MD, HTML, DOC, DOCX
3. **Run upload script**: `../scripts/upload-legal-data.bat` (Windows) or `../scripts/upload-legal-data.sh` (Linux/Mac)

## Where to Get Legal Documents

### IPC (Indian Penal Code)
- Official source: https://legislative.gov.in/
- Download sections as PDF files

### BNS (Bharatiya Nyaya Sanhita)
- Official source: https://legislative.gov.in/
- Download the new criminal code sections

### Case Law
- Supreme Court: https://main.sci.gov.in/judgments
- High Courts: Individual state high court websites
- Legal databases: Manupatra, SCC Online (subscription required)

## Sample File Names

```
ipc/
  - ipc-section-302-murder.pdf
  - ipc-section-420-cheating.pdf

bns/
  - bns-section-101.pdf
  - bns-section-102.pdf

case-law/
  - sc-2023-criminal-appeal-1234.pdf
  - hc-delhi-2022-bail-application-567.pdf
```

## Next Steps

After adding documents:
1. Run: `cd ../scripts`
2. Execute: `upload-legal-data.bat ..\legal-data` (Windows)
3. Verify: `aws s3 ls s3://nyaya-legal-databases/ --recursive`

## Note

This directory is in `.gitignore` to avoid committing large legal documents to version control.
