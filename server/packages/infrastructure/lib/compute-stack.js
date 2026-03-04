"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComputeStack = void 0;
const cdk = __importStar(require("aws-cdk-lib"));
const lambda = __importStar(require("aws-cdk-lib/aws-lambda"));
const aws_lambda_nodejs_1 = require("aws-cdk-lib/aws-lambda-nodejs");
const path = __importStar(require("path"));
class ComputeStack extends cdk.Stack {
    constructor(scope, id, props) {
        super(scope, id, props);
        this.lambdaFunctions = {};
        const depsLockFilePath = path.join(__dirname, '../../../package-lock.json');
        // Upload Handler
        const uploadHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'UploadHandler', {
            runtime: lambda.Runtime.NODEJS_20_X,
            entry: path.join(__dirname, '../../lambda-functions/document-processor/upload-handler/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            environment: {
                DOCUMENTS_TABLE: props.documentsTable.tableName,
                DOCUMENT_BUCKET: props.documentBucket.bucketName,
            },
            timeout: cdk.Duration.seconds(30),
            memorySize: 512,
        });
        props.documentBucket.grantReadWrite(uploadHandler);
        props.documentsTable.grantReadWriteData(uploadHandler);
        this.lambdaFunctions['uploadHandler'] = uploadHandler;
        // List Documents Handler (Python)
        const listDocuments = new lambda.Function(this, 'ListDocuments', {
            runtime: lambda.Runtime.PYTHON_3_10,
            code: lambda.Code.fromAsset(path.join(__dirname, '../../lambda-functions/document-processor/list-documents-py')),
            handler: 'lambda_function.handler',
            environment: {
                DOCUMENTS_TABLE: props.documentsTable.tableName,
            },
            timeout: cdk.Duration.seconds(30),
            memorySize: 512,
        });
        props.documentsTable.grantReadData(listDocuments);
        this.lambdaFunctions['listDocuments'] = listDocuments;
        // Get Upload URL Handler (Python)
        const getUploadUrl = new lambda.Function(this, 'GetUploadUrl', {
            runtime: lambda.Runtime.PYTHON_3_10,
            code: lambda.Code.fromAsset(path.join(__dirname, '../../lambda-functions/document-processor/get-upload-url-py')),
            handler: 'lambda_function.handler',
            environment: {
                DOCUMENTS_TABLE: props.documentsTable.tableName,
                DOCUMENT_BUCKET: props.documentBucket.bucketName,
            },
            timeout: cdk.Duration.seconds(30),
            memorySize: 512,
        });
        props.documentBucket.grantPut(getUploadUrl);
        props.documentsTable.grantWriteData(getUploadUrl);
        this.lambdaFunctions['getUploadUrl'] = getUploadUrl;
        // Textract Processor
        const textractProcessor = new aws_lambda_nodejs_1.NodejsFunction(this, 'TextractProcessor', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/document-processor/textract-processor/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            timeout: cdk.Duration.minutes(5),
            memorySize: 1024,
        });
        props.documentBucket.grantRead(textractProcessor);
        this.lambdaFunctions['textractProcessor'] = textractProcessor;
        // Contradiction Analyzer
        const contradictionAnalyzer = new aws_lambda_nodejs_1.NodejsFunction(this, 'ContradictionAnalyzer', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/contradiction-analyzer/analyze-handler/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            timeout: cdk.Duration.minutes(5),
            memorySize: 2048,
        });
        this.lambdaFunctions['contradictionAnalyzer'] = contradictionAnalyzer;
        // Legal Research Handler (Python)
        const legalResearchHandler = new lambda.Function(this, 'LegalResearchHandler', {
            runtime: lambda.Runtime.PYTHON_3_10,
            code: lambda.Code.fromAsset(path.join(__dirname, '../../lambda-functions/legal-research/search-handler')),
            handler: 'lambda_function.lambda_handler',
            timeout: cdk.Duration.minutes(2),
            memorySize: 2048,
            environment: {
                KNOWLEDGE_BASE_ID: process.env.KNOWLEDGE_BASE_ID || '',
                OPENSEARCH_COLLECTION_ARN: process.env.OPENSEARCH_COLLECTION_ARN || '',
                OPENSEARCH_VECTOR_INDEX: process.env.OPENSEARCH_VECTOR_INDEX || 'nyaya-legal-index',
                LEGAL_BUCKET_NAME: process.env.LEGAL_BUCKET_NAME || 'nyaya-legal-kb',
            },
        });
        this.lambdaFunctions['legalResearchHandler'] = legalResearchHandler;
        // Draft Generator
        const draftGenerator = new aws_lambda_nodejs_1.NodejsFunction(this, 'DraftGenerator', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/draft-generator/draft-handler/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            timeout: cdk.Duration.minutes(3),
            memorySize: 2048,
        });
        this.lambdaFunctions['draftGenerator'] = draftGenerator;
        // Translation Handler
        const translationHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'TranslationHandler', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/translation/translate-handler/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            timeout: cdk.Duration.minutes(2),
            memorySize: 1024,
        });
        this.lambdaFunctions['translationHandler'] = translationHandler;
        // Draft Storage Handler
        const draftStorageHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'DraftStorageHandler', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/draft-generator/draft-storage/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            environment: {
                DRAFTS_TABLE: props.draftsTable.tableName,
                DRAFTS_BUCKET: props.documentBucket.bucketName,
            },
            timeout: cdk.Duration.minutes(2),
            memorySize: 512,
        });
        props.documentBucket.grantReadWrite(draftStorageHandler);
        props.draftsTable.grantReadWriteData(draftStorageHandler);
        this.lambdaFunctions['draftStorageHandler'] = draftStorageHandler;
        // Template Manager Handler
        const templateManagerHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'TemplateManagerHandler', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/draft-generator/template-manager/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            environment: {
                TEMPLATES_TABLE: props.templatesTable.tableName,
            },
            timeout: cdk.Duration.minutes(1),
            memorySize: 256,
        });
        props.templatesTable.grantReadData(templateManagerHandler);
        this.lambdaFunctions['templateManagerHandler'] = templateManagerHandler;
        // Glossary Manager Handler
        const glossaryManagerHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'GlossaryManagerHandler', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/translation/glossary-manager/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            environment: {
                GLOSSARY_TABLE: props.glossaryTable.tableName,
            },
            timeout: cdk.Duration.minutes(1),
            memorySize: 256,
        });
        props.glossaryTable.grantReadData(glossaryManagerHandler);
        this.lambdaFunctions['glossaryManagerHandler'] = glossaryManagerHandler;
        // OpenSearch Indexer Handler
        const opensearchIndexerHandler = new aws_lambda_nodejs_1.NodejsFunction(this, 'OpenSearchIndexerHandler', {
            runtime: lambda.Runtime.NODEJS_18_X,
            entry: path.join(__dirname, '../../lambda-functions/document-processor/opensearch-indexer/index.ts'),
            handler: 'handler',
            depsLockFilePath,
            environment: {
                DOCUMENTS_TABLE: props.documentsTable.tableName,
            },
            timeout: cdk.Duration.minutes(5),
            memorySize: 512,
        });
        props.documentsTable.grantReadWriteData(opensearchIndexerHandler);
        this.lambdaFunctions['opensearchIndexerHandler'] = opensearchIndexerHandler;
    }
}
exports.ComputeStack = ComputeStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcHV0ZS1zdGFjay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbImNvbXB1dGUtc3RhY2sudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsaURBQW1DO0FBQ25DLCtEQUFpRDtBQUNqRCxxRUFBK0Q7QUFHL0QsMkNBQTZCO0FBWTdCLE1BQWEsWUFBYSxTQUFRLEdBQUcsQ0FBQyxLQUFLO0lBR3pDLFlBQVksS0FBZ0IsRUFBRSxFQUFVLEVBQUUsS0FBd0I7UUFDaEUsS0FBSyxDQUFDLEtBQUssRUFBRSxFQUFFLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFFeEIsSUFBSSxDQUFDLGVBQWUsR0FBRyxFQUFFLENBQUM7UUFFMUIsTUFBTSxnQkFBZ0IsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSw0QkFBNEIsQ0FBQyxDQUFDO1FBRTVFLGlCQUFpQjtRQUNqQixNQUFNLGFBQWEsR0FBRyxJQUFJLGtDQUFjLENBQUMsSUFBSSxFQUFFLGVBQWUsRUFBRTtZQUM5RCxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLEtBQUssRUFBRSxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxtRUFBbUUsQ0FBQztZQUNoRyxPQUFPLEVBQUUsU0FBUztZQUNsQixnQkFBZ0I7WUFDaEIsV0FBVyxFQUFFO2dCQUNYLGVBQWUsRUFBRSxLQUFLLENBQUMsY0FBYyxDQUFDLFNBQVM7Z0JBQy9DLGVBQWUsRUFBRSxLQUFLLENBQUMsY0FBYyxDQUFDLFVBQVU7YUFDakQ7WUFDRCxPQUFPLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ2pDLFVBQVUsRUFBRSxHQUFHO1NBQ2hCLENBQUMsQ0FBQztRQUVILEtBQUssQ0FBQyxjQUFjLENBQUMsY0FBYyxDQUFDLGFBQWEsQ0FBQyxDQUFDO1FBQ25ELEtBQUssQ0FBQyxjQUFjLENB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WUFDaEIsV0FBVyxFQUFFO2dCQUNYLGNBQWMsRUFBRSxLQUFLLENBQUMsYUFBYSxDQUFDLFNBQVM7YUFDOUM7WUFDRCxPQUFPLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDO1lBQ2hDLFVBQVUsRUFBRSxHQUFHO1NBQ2hCLENBQUMsQ0FBQztRQUVILEtBQUssQ0FBQyxhQUFhLENBQUMsYUFBYSxDQUFDLHNCQUFzQixDQUFDLENBQUM7UUFDMUQsSUFBSSxDQUFDLGVBQWUsQ0FBQyx3QkFBd0IsQ0FBQyxHQUFHLHNCQUFzQixDQUFDO1FBRXhFLDZCQUE2QjtRQUM3QixNQUFNLHdCQUF3QixHQUFHLElBQUksa0NBQWMsQ0FBQyxJQUFJLEVBQUUsMEJBQTBCLEVBQUU7WUFDcEYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxLQUFLLEVBQUUsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsdUVBQXVFLENBQUM7WUFDcEcsT0FBTyxFQUFFLFNBQVM7WUFDbEIsZ0JBQWdCO1lBQ2hCLFdBQVcsRUFBRTtnQkFDWCxlQUFlLEVBQUUsS0FBSyxDQUFDLGNBQWMsQ0FBQyxTQUFTO2FBQ2hEO1lBQ0QsT0FBTyxFQUFFLEdBQUcsQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQztZQUNoQyxVQUFVLEVBQUUsR0FBRztTQUNoQixDQUFDLENBQUM7UUFFSCxLQUFLLENBQUMsY0FBYyxDQUFDLGtCQUFrQixDQUFDLHdCQUF3QixDQUFDLENBQUM7UUFDbEUsSUFBSSxDQUFDLGVBQWUsQ0FBQywwQkFBMEIsQ0FBQyxHQUFHLHdCQUF3QixDQUFDO0lBQzlFLENBQUM7Q0FDRjtBQWpNRCxvQ0FpTUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBjZGsgZnJvbSAnYXdzLWNkay1saWInO1xuaW1wb3J0ICogYXMgbGFtYmRhIGZyb20gJ2F3cy1jZGstbGliL2F3cy1sYW1iZGEnO1xuaW1wb3J0IHsgTm9kZWpzRnVuY3Rpb24gfSBmcm9tICdhd3MtY2RrLWxpYi9hd3MtbGFtYmRhLW5vZGVqcyc7XG5pbXBvcnQgKiBhcyBzMyBmcm9tICdhd3MtY2RrLWxpYi9hd3MtczMnO1xuaW1wb3J0ICogYXMgZHluYW1vZGIgZnJvbSAnYXdzLWNkay1saWIvYXdzLWR5bmFtb2RiJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBDb25zdHJ1Y3QgfSBmcm9tICdjb25zdHJ1Y3RzJztcblxuaW50ZXJmYWNlIENvbXB1dGVTdGFja1Byb3BzIGV4dGVuZHMgY2RrLlN0YWNrUHJvcHMge1xuICBkb2N1bWVudEJ1Y2tldDogczMuQnVja2V0O1xuICBkb2N1bWVudHNUYWJsZTogZHluYW1vZGIuVGFibGU7XG4gIHVzZXJzVGFibGU6IGR5bmFtb2RiLlRhYmxlO1xuICBkcmFmdHNUYWJsZTogZHluYW1vZGIuVGFibGU7XG4gIHRlbXBsYXRlc1RhYmxlOiBkeW5hbW9kYi5UYWJsZTtcbiAgZ2xvc3NhcnlUYWJsZTogZHluYW1vZGIuVGFibGU7XG59XG5cbmV4cG9ydCBjbGFzcyBDb21wdXRlU3RhY2sgZXh0ZW5kcyBjZGsuU3RhY2sge1xuICBwdWJsaWMgcmVhZG9ubHkgbGFtYmRhRnVuY3Rpb25zOiB7IFtrZXk6IHN0cmluZ106IGxhbWJkYS5JRnVuY3Rpb24gfTtcblxuICBjb25zdHJ1Y3RvcihzY29wZTogQ29uc3RydWN0LCBpZDogc3RyaW5nLCBwcm9wczogQ29tcHV0ZVN0YWNrUHJvcHMpIHtcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zID0ge307XG5cbiAgICBjb25zdCBkZXBzTG9ja0ZpbGVQYXRoID0gcGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uLy4uL3BhY2thZ2UtbG9jay5qc29uJyk7XG5cbiAgICAvLyBVcGxvYWQgSGFuZGxlclxuICAgIGNvbnN0IHVwbG9hZEhhbmRsZXIgPSBuZXcgTm9kZWpzRnVuY3Rpb24odGhpcywgJ1VwbG9hZEhhbmRsZXInLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMjBfWCxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kb2N1bWVudC1wcm9jZXNzb3IvdXBsb2FkLWhhbmRsZXIvaW5kZXgudHMnKSxcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcbiAgICAgIGRlcHNMb2NrRmlsZVBhdGgsXG4gICAgICBlbnZpcm9ubWVudDoge1xuICAgICAgICBET0NVTUVOVFNfVEFCTEU6IHByb3BzLmRvY3VtZW50c1RhYmxlLnRhYmxlTmFtZSxcbiAgICAgICAgRE9DVU1FTlRfQlVDS0VUOiBwcm9wcy5kb2N1bWVudEJ1Y2tldC5idWNrZXROYW1lLFxuICAgICAgfSxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5zZWNvbmRzKDMwKSxcbiAgICAgIG1lbW9yeVNpemU6IDUxMixcbiAgICB9KTtcblxuICAgIHByb3BzLmRvY3VtZW50QnVja2V0LmdyYW50UmVhZFdyaXRlKHVwbG9hZEhhbmRsZXIpO1xuICAgIHByb3BzLmRvY3VtZW50c1RhYmxlLmdyYW50UmVhZFdyaXRlRGF0YSh1cGxvYWRIYW5kbGVyKTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWyd1cGxvYWRIYW5kbGVyJ10gPSB1cGxvYWRIYW5kbGVyO1xuXG4gICAgLy8gTGlzdCBEb2N1bWVudHMgSGFuZGxlciAoUHl0aG9uKVxuICAgIGNvbnN0IGxpc3REb2N1bWVudHMgPSBuZXcgbGFtYmRhLkZ1bmN0aW9uKHRoaXMsICdMaXN0RG9jdW1lbnRzJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuUFlUSE9OXzNfMTAsXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvZG9jdW1lbnQtcHJvY2Vzc29yL2xpc3QtZG9jdW1lbnRzLXB5JykpLFxuICAgICAgaGFuZGxlcjogJ2xhbWJkYV9mdW5jdGlvbi5oYW5kbGVyJyxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIERPQ1VNRU5UU19UQUJMRTogcHJvcHMuZG9jdW1lbnRzVGFibGUudGFibGVOYW1lLFxuICAgICAgfSxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5zZWNvbmRzKDMwKSxcbiAgICAgIG1lbW9yeVNpemU6IDUxMixcbiAgICB9KTtcblxuICAgIHByb3BzLmRvY3VtZW50c1RhYmxlLmdyYW50UmVhZERhdGEobGlzdERvY3VtZW50cyk7XG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ2xpc3REb2N1bWVudHMnXSA9IGxpc3REb2N1bWVudHM7XG5cbiAgICAvLyBHZXQgVXBsb2FkIFVSTCBIYW5kbGVyIChQeXRob24pXG4gICAgY29uc3QgZ2V0VXBsb2FkVXJsID0gbmV3IGxhbWJkYS5GdW5jdGlvbih0aGlzLCAnR2V0VXBsb2FkVXJsJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuUFlUSE9OXzNfMTAsXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvZG9jdW1lbnQtcHJvY2Vzc29yL2dldC11cGxvYWQtdXJsLXB5JykpLFxuICAgICAgaGFuZGxlcjogJ2xhbWJkYV9mdW5jdGlvbi5oYW5kbGVyJyxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIERPQ1VNRU5UU19UQUJMRTogcHJvcHMuZG9jdW1lbnRzVGFibGUudGFibGVOYW1lLFxuICAgICAgICBET0NVTUVOVF9CVUNLRVQ6IHByb3BzLmRvY3VtZW50QnVja2V0LmJ1Y2tldE5hbWUsXG4gICAgICB9LFxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLnNlY29uZHMoMzApLFxuICAgICAgbWVtb3J5U2l6ZTogNTEyLFxuICAgIH0pO1xuXG4gICAgcHJvcHMuZG9jdW1lbnRCdWNrZXQuZ3JhbnRQdXQoZ2V0VXBsb2FkVXJsKTtcbiAgICBwcm9wcy5kb2N1bWVudHNUYWJsZS5ncmFudFdyaXRlRGF0YShnZXRVcGxvYWRVcmwpO1xuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydnZXRVcGxvYWRVcmwnXSA9IGdldFVwbG9hZFVybDtcblxuICAgIC8vIFRleHRyYWN0IFByb2Nlc3NvclxuICAgIGNvbnN0IHRleHRyYWN0UHJvY2Vzc29yID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdUZXh0cmFjdFByb2Nlc3NvcicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICcuLi8uLi9sYW1iZGEtZnVuY3Rpb25zL2RvY3VtZW50LXByb2Nlc3Nvci90ZXh0cmFjdC1wcm9jZXNzb3IvaW5kZXgudHMnKSxcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcbiAgICAgIGRlcHNMb2NrRmlsZVBhdGgsXG4gICAgICB0aW1lb3V0OiBjZGsuRHVyYXRpb24ubWludXRlcyg1KSxcbiAgICAgIG1lbW9yeVNpemU6IDEwMjQsXG4gICAgfSk7XG5cbiAgICBwcm9wcy5kb2N1bWVudEJ1Y2tldC5ncmFudFJlYWQodGV4dHJhY3RQcm9jZXNzb3IpO1xuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWyd0ZXh0cmFjdFByb2Nlc3NvciddID0gdGV4dHJhY3RQcm9jZXNzb3I7XG5cbiAgICAvLyBDb250cmFkaWN0aW9uIEFuYWx5emVyXG4gICAgY29uc3QgY29udHJhZGljdGlvbkFuYWx5emVyID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdDb250cmFkaWN0aW9uQW5hbHl6ZXInLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9jb250cmFkaWN0aW9uLWFuYWx5emVyL2FuYWx5emUtaGFuZGxlci9pbmRleC50cycpLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDUpLFxuICAgICAgbWVtb3J5U2l6ZTogMjA0OCxcbiAgICB9KTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydjb250cmFkaWN0aW9uQW5hbHl6ZXInXSA9IGNvbnRyYWRpY3Rpb25BbmFseXplcjtcblxuICAgIC8vIExlZ2FsIFJlc2VhcmNoIEhhbmRsZXIgKFB5dGhvbilcbiAgICBjb25zdCBsZWdhbFJlc2VhcmNoSGFuZGxlciA9IG5ldyBsYW1iZGEuRnVuY3Rpb24odGhpcywgJ0xlZ2FsUmVzZWFyY2hIYW5kbGVyJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuUFlUSE9OXzNfMTAsXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvbGVnYWwtcmVzZWFyY2gvc2VhcmNoLWhhbmRsZXInKSksXG4gICAgICBoYW5kbGVyOiAnbGFtYmRhX2Z1bmN0aW9uLmxhbWJkYV9oYW5kbGVyJyxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDIpLFxuICAgICAgbWVtb3J5U2l6ZTogMjA0OCxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIEtOT1dMRURHRV9CQVNFX0lEOiBwcm9jZXNzLmVudi5LTk9XTEVER0VfQkFTRV9JRCB8fCAnJyxcbiAgICAgICAgT1BFTlNFQVJDSF9DT0xMRUNUSU9OX0FSTjogcHJvY2Vzcy5lbnYuT1BFTlNFQVJDSF9DT0xMRUNUSU9OX0FSTiB8fCAnJyxcbiAgICAgICAgT1BFTlNFQVJDSF9WRUNUT1JfSU5ERVg6IHByb2Nlc3MuZW52Lk9QRU5TRUFSQ0hfVkVDVE9SX0lOREVYIHx8ICdueWF5YS1sZWdhbC1pbmRleCcsXG4gICAgICAgIExFR0FMX0JVQ0tFVF9OQU1FOiBwcm9jZXNzLmVudi5MRUdBTF9CVUNLRVRfTkFNRSB8fCAnbnlheWEtbGVnYWwta2InLFxuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydsZWdhbFJlc2VhcmNoSGFuZGxlciddID0gbGVnYWxSZXNlYXJjaEhhbmRsZXI7XG5cbiAgICAvLyBEcmFmdCBHZW5lcmF0b3JcbiAgICBjb25zdCBkcmFmdEdlbmVyYXRvciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnRHJhZnRHZW5lcmF0b3InLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kcmFmdC1nZW5lcmF0b3IvZHJhZnQtaGFuZGxlci9pbmRleC50cycpLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDMpLFxuICAgICAgbWVtb3J5U2l6ZTogMjA0OCxcbiAgICB9KTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydkcmFmdEdlbmVyYXRvciddID0gZHJhZnRHZW5lcmF0b3I7XG5cbiAgICAvLyBUcmFuc2xhdGlvbiBIYW5kbGVyXG4gICAgY29uc3QgdHJhbnNsYXRpb25IYW5kbGVyID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdUcmFuc2xhdGlvbkhhbmRsZXInLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy90cmFuc2xhdGlvbi90cmFuc2xhdGUtaGFuZGxlci9pbmRleC50cycpLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDIpLFxuICAgICAgbWVtb3J5U2l6ZTogMTAyNCxcbiAgICB9KTtcblxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWyd0cmFuc2xhdGlvbkhhbmRsZXInXSA9IHRyYW5zbGF0aW9uSGFuZGxlcjtcblxuICAgIC8vIERyYWZ0IFN0b3JhZ2UgSGFuZGxlclxuICAgIGNvbnN0IGRyYWZ0U3RvcmFnZUhhbmRsZXIgPSBuZXcgTm9kZWpzRnVuY3Rpb24odGhpcywgJ0RyYWZ0U3RvcmFnZUhhbmRsZXInLCB7XG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kcmFmdC1nZW5lcmF0b3IvZHJhZnQtc3RvcmFnZS9pbmRleC50cycpLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIERSQUZUU19UQUJMRTogcHJvcHMuZHJhZnRzVGFibGUudGFibGVOYW1lLFxuICAgICAgICBEUkFGVFNfQlVDS0VUOiBwcm9wcy5kb2N1bWVudEJ1Y2tldC5idWNrZXROYW1lLFxuICAgICAgfSxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDIpLFxuICAgICAgbWVtb3J5U2l6ZTogNTEyLFxuICAgIH0pO1xuXG4gICAgcHJvcHMuZG9jdW1lbnRCdWNrZXQuZ3JhbnRSZWFkV3JpdGUoZHJhZnRTdG9yYWdlSGFuZGxlcik7XG4gICAgcHJvcHMuZHJhZnRzVGFibGUuZ3JhbnRSZWFkV3JpdGVEYXRhKGRyYWZ0U3RvcmFnZUhhbmRsZXIpO1xuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydkcmFmdFN0b3JhZ2VIYW5kbGVyJ10gPSBkcmFmdFN0b3JhZ2VIYW5kbGVyO1xuXG4gICAgLy8gVGVtcGxhdGUgTWFuYWdlciBIYW5kbGVyXG4gICAgY29uc3QgdGVtcGxhdGVNYW5hZ2VySGFuZGxlciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnVGVtcGxhdGVNYW5hZ2VySGFuZGxlcicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICcuLi8uLi9sYW1iZGEtZnVuY3Rpb25zL2RyYWZ0LWdlbmVyYXRvci90ZW1wbGF0ZS1tYW5hZ2VyL2luZGV4LnRzJyksXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxuICAgICAgZW52aXJvbm1lbnQ6IHtcbiAgICAgICAgVEVNUExBVEVTX1RBQkxFOiBwcm9wcy50ZW1wbGF0ZXNUYWJsZS50YWJsZU5hbWUsXG4gICAgICB9LFxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLm1pbnV0ZXMoMSksXG4gICAgICBtZW1vcnlTaXplOiAyNTYsXG4gICAgfSk7XG5cbiAgICBwcm9wcy50ZW1wbGF0ZXNUYWJsZS5ncmFudFJlYWREYXRhKHRlbXBsYXRlTWFuYWdlckhhbmRsZXIpO1xuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWyd0ZW1wbGF0ZU1hbmFnZXJIYW5kbGVyJ10gPSB0ZW1wbGF0ZU1hbmFnZXJIYW5kbGVyO1xuXG4gICAgLy8gR2xvc3NhcnkgTWFuYWdlciBIYW5kbGVyXG4gICAgY29uc3QgZ2xvc3NhcnlNYW5hZ2VySGFuZGxlciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnR2xvc3NhcnlNYW5hZ2VySGFuZGxlcicsIHtcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICcuLi8uLi9sYW1iZGEtZnVuY3Rpb25zL3RyYW5zbGF0aW9uL2dsb3NzYXJ5LW1hbmFnZXIvaW5kZXgudHMnKSxcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcbiAgICAgIGRlcHNMb2NrRmlsZVBhdGgsXG4gICAgICBlbnZpcm9ubWVudDoge1xuICAgICAgICBHTE9TU0FSWV9UQUJMRTogcHJvcHMuZ2xvc3NhcnlUYWJsZS50YWJsZU5hbWUsXG4gICAgICB9LFxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLm1pbnV0ZXMoMSksXG4gICAgICBtZW1vcnlTaXplOiAyNTYsXG4gICAgfSk7XG5cbiAgICBwcm9wcy5nbG9zc2FyeVRhYmxlLmdyYW50UmVhZERhdGEoZ2xvc3NhcnlNYW5hZ2VySGFuZGxlcik7XG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ2dsb3NzYXJ5TWFuYWdlckhhbmRsZXInXSA9IGdsb3NzYXJ5TWFuYWdlckhhbmRsZXI7XG5cbiAgICAvLyBPcGVuU2VhcmNoIEluZGV4ZXIgSGFuZGxlclxuICAgIGNvbnN0IG9wZW5zZWFyY2hJbmRleGVySGFuZGxlciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnT3BlblNlYXJjaEluZGV4ZXJIYW5kbGVyJywge1xuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvZG9jdW1lbnQtcHJvY2Vzc29yL29wZW5zZWFyY2gtaW5kZXhlci9pbmRleC50cycpLFxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcbiAgICAgIGVudmlyb25tZW50OiB7XG4gICAgICAgIERPQ1VNRU5UU19UQUJMRTogcHJvcHMuZG9jdW1lbnRzVGFibGUudGFibGVOYW1lLFxuICAgICAgfSxcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDUpLFxuICAgICAgbWVtb3J5U2l6ZTogNTEyLFxuICAgIH0pO1xuXG4gICAgcHJvcHMuZG9jdW1lbnRzVGFibGUuZ3JhbnRSZWFkV3JpdGVEYXRhKG9wZW5zZWFyY2hJbmRleGVySGFuZGxlcik7XG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ29wZW5zZWFyY2hJbmRleGVySGFuZGxlciddID0gb3BlbnNlYXJjaEluZGV4ZXJIYW5kbGVyO1xuICB9XG59XG4iXX0=