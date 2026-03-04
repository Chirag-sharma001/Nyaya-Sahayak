@echo off
set TABLE_NAME=NyayaStorageStack-DocumentsTable7E808EE5-1HAZPQMJJI057

echo Adding test documents to DynamoDB...

aws dynamodb put-item --table-name %TABLE_NAME% --region us-east-1 --item file://doc1.json
aws dynamodb put-item --table-name %TABLE_NAME% --region us-east-1 --item file://doc2.json

echo Verifying documents...
aws dynamodb scan --table-name %TABLE_NAME% --region us-east-1

echo Updating Lambda environment variables...
aws lambda update-function-configuration --function-name NyayaComputeStack-UploadHandler4CB020C5-Ac8pdaCYW5S6 --environment "Variables={DOCUMENTS_TABLE=%TABLE_NAME%,AWS_REGION=us-east-1}" --region us-east-1

echo Done!
pause
