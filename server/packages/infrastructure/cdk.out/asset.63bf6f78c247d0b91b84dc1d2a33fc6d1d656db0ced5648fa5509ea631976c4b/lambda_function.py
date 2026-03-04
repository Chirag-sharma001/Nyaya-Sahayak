import json
import os
import uuid
from datetime import datetime
import boto3

s3 = boto3.client('s3', region_name='us-east-1')
dynamodb = boto3.client('dynamodb', region_name='us-east-1')

def handler(event, context):
    try:
        body = json.loads(event.get('body', '{}'))
        file_name = body.get('fileName')
        file_size = body.get('fileSize')
        
        if not file_name or not file_size:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': {'code': 'VALIDATION_ERROR', 'message': 'fileName and fileSize required'}})
            }
        
        document_id = str(uuid.uuid4())
        s3_key = f"uploads/{document_id}/{file_name}"
        bucket = os.environ['DOCUMENT_BUCKET']
        
        # Generate presigned URL using Lambda execution role
        upload_url = s3.generate_presigned_url(
            'put_object',
            Params={
                'Bucket': bucket,
                'Key': s3_key
            },
            ExpiresIn=3600
        )
        
        # Save metadata
        dynamodb.put_item(
            TableName=os.environ['DOCUMENTS_TABLE'],
            Item={
                'documentId': {'S': document_id},
                'fileName': {'S': file_name},
                'fileType': {'S': 'pdf' if file_name.endswith('.pdf') else 'image'},
                'fileSize': {'N': str(file_size)},
                'uploadedBy': {'S': body.get('uploadedBy', 'unknown')},
                'uploadedAt': {'S': datetime.utcnow().isoformat() + 'Z'},
                's3Key': {'S': s3_key},
                'status': {'S': 'pending'}
            }
        )
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'success': True,
                'data': {
                    'upload': {
                        'documentId': document_id,
                        'uploadUrl': upload_url,
                        's3Key': s3_key
                    }
                },
                'timestamp': datetime.utcnow().isoformat() + 'Z'
            })
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': {'code': 'INTERNAL_ERROR', 'message': str(e)}})
        }
