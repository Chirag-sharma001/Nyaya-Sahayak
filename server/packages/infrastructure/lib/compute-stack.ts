import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import { Construct } from 'constructs';

interface ComputeStackProps extends cdk.StackProps {
  documentBucket: s3.Bucket;
  documentsTable: dynamodb.Table;
  usersTable: dynamodb.Table;
}

export class ComputeStack extends cdk.Stack {
  public readonly lambdaFunctions: { [key: string]: lambda.Function };

  constructor(scope: Construct, id: string, props: ComputeStackProps) {
    super(scope, id, props);

    this.lambdaFunctions = {};

    // Upload Handler
    const uploadHandler = new lambda.Function(this, 'UploadHandler', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/document-processor/upload-handler'),
      environment: {
        DOCUMENTS_TABLE: props.documentsTable.tableName,
        DOCUMENT_BUCKET: props.documentBucket.bucketName,
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
    });

    props.documentBucket.grantReadWrite(uploadHandler);
    props.documentsTable.grantReadWriteData(uploadHandler);
    props.documentBucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(uploadHandler)
    );

    this.lambdaFunctions['uploadHandler'] = uploadHandler;

    // Textract Processor
    const textractProcessor = new lambda.Function(this, 'TextractProcessor', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/document-processor/textract-processor'),
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
    });

    props.documentBucket.grantRead(textractProcessor);
    this.lambdaFunctions['textractProcessor'] = textractProcessor;

    // Contradiction Analyzer
    const contradictionAnalyzer = new lambda.Function(this, 'ContradictionAnalyzer', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/contradiction-analyzer/analyze-handler'),
      timeout: cdk.Duration.minutes(5),
      memorySize: 2048,
    });

    this.lambdaFunctions['contradictionAnalyzer'] = contradictionAnalyzer;

    // Legal Research Handler
    const legalResearchHandler = new lambda.Function(this, 'LegalResearchHandler', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/legal-research/search-handler'),
      timeout: cdk.Duration.seconds(30),
      memorySize: 1024,
    });

    this.lambdaFunctions['legalResearchHandler'] = legalResearchHandler;

    // Draft Generator
    const draftGenerator = new lambda.Function(this, 'DraftGenerator', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/draft-generator/draft-handler'),
      timeout: cdk.Duration.minutes(3),
      memorySize: 2048,
    });

    this.lambdaFunctions['draftGenerator'] = draftGenerator;

    // Translation Handler
    const translationHandler = new lambda.Function(this, 'TranslationHandler', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../../lambda-functions/translation/translate-handler'),
      timeout: cdk.Duration.minutes(2),
      memorySize: 1024,
    });

    this.lambdaFunctions['translationHandler'] = translationHandler;
  }
}
