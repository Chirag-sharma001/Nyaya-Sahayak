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
            runtime: lambda.Runtime.NODEJS_18_X,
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29tcHV0ZS1zdGFjay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbImNvbXB1dGUtc3RhY2sudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsaURBQW1DO0FBQ25DLCtEQUFpRDtBQUNqRCxxRUFBK0Q7QUFHL0QsMkNBQTZCO0FBWTdCLE1BQWEsWUFBYSxTQUFRLEdBQUcsQ0FBQyxLQUFLO0lBR3pDLFlBQVksS0FBZ0IsRUFBRSxFQUFVLEVBQUUsS0FBd0I7UUFDaEUsS0FBSyxDQUFDLEtBQUssRUFBRSxFQUFFLEVBQUUsS0FBSyxDQUFDLENBQUM7UUFFeEIsSUFBSSxDQUFDLGVBQWUsR0FBRyxFQUFFLENBQUM7UUFFMUIsTUFBTSxnQkFBZ0IsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSw0QkFBNEIsQ0FBQyxDQUFDO1FBRTVFLGlCQUFpQjtRQUNqQixNQUFNLGFBQWEsR0FBRyxJQUFJLGtDQUFjLENBQUMsSUFBSSxFQUFFLGVBQWUsRUFBRTtZQUM5RCxPQUFPLEVBQUUsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXO1lBQ25DLEtBQUssRUFBRSxJQUFJLENBQUMsSUFBSSxDQUFDLFNBQVMsRUFBRSxtRUFBbUUsQ0FBQztZQUNoRyxPQUFPLEVBQUUsU0FBUztZQUNsQixnQkFBZ0I7WUFDaEIsV0FBVyxFQUFFO2dCQUNYLGVBQWUsRUFBRSxLQUFLLENBQUMsY0FBYyxDQUFDLFNBQVM7Z0JBQy9DLGVBQWUsRUFBRSxLQUFLLENBQUMsY0FBYyxDQUFDLFVBQVU7YUFDakQ7WUFDRCxPQUFPLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxPQUFPLENBQUMsRUFBRSxDQUFDO1lBQ2pDLFVBQVUsRUFBRSxHQUFHO1NBQ2hCLENBQUMsQ0FBQztRQUVILEtBQUssQ0FBQyxjQUFjLENBQUMsY0FBYyxDQUFDLGFBQWEsQ0FBQyxDQUFDO1FBQ25ELEtBQUssQ0FBQyxjQUFjLENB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QUMsYUFBYSxDQUFDLHNCQUFzQixDQUFDLENBQUM7UUFDMUQsSUFBSSxDQUFDLGVBQWUsQ0FBQyx3QkFBd0IsQ0FBQyxHQUFHLHNCQUFzQixDQUFDO1FBRXhFLDZCQUE2QjtRQUM3QixNQUFNLHdCQUF3QixHQUFHLElBQUksa0NBQWMsQ0FBQyxJQUFJLEVBQUUsMEJBQTBCLEVBQUU7WUFDcEYsT0FBTyxFQUFFLE1BQU0sQ0FBQyxPQUFPLENBQUMsV0FBVztZQUNuQyxLQUFLLEVBQUUsSUFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsdUVBQXVFLENBQUM7WUFDcEcsT0FBTyxFQUFFLFNBQVM7WUFDbEIsZ0JBQWdCO1lBQ2hCLFdBQVcsRUFBRTtnQkFDWCxlQUFlLEVBQUUsS0FBSyxDQUFDLGNBQWMsQ0FBQyxTQUFTO2FBQ2hEO1lBQ0QsT0FBTyxFQUFFLEdBQUcsQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQztZQUNoQyxVQUFVLEVBQUUsR0FBRztTQUNoQixDQUFDLENBQUM7UUFFSCxLQUFLLENBQUMsY0FBYyxDQUFDLGtCQUFrQixDQUFDLHdCQUF3QixDQUFDLENBQUM7UUFDbEUsSUFBSSxDQUFDLGVBQWUsQ0FBQywwQkFBMEIsQ0FBQyxHQUFHLHdCQUF3QixDQUFDO0lBQzlFLENBQUM7Q0FDRjtBQWpLRCxvQ0FpS0MiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBjZGsgZnJvbSAnYXdzLWNkay1saWInO1xyXG5pbXBvcnQgKiBhcyBsYW1iZGEgZnJvbSAnYXdzLWNkay1saWIvYXdzLWxhbWJkYSc7XHJcbmltcG9ydCB7IE5vZGVqc0Z1bmN0aW9uIH0gZnJvbSAnYXdzLWNkay1saWIvYXdzLWxhbWJkYS1ub2RlanMnO1xyXG5pbXBvcnQgKiBhcyBzMyBmcm9tICdhd3MtY2RrLWxpYi9hd3MtczMnO1xyXG5pbXBvcnQgKiBhcyBkeW5hbW9kYiBmcm9tICdhd3MtY2RrLWxpYi9hd3MtZHluYW1vZGInO1xyXG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xyXG5pbXBvcnQgeyBDb25zdHJ1Y3QgfSBmcm9tICdjb25zdHJ1Y3RzJztcclxuXHJcbmludGVyZmFjZSBDb21wdXRlU3RhY2tQcm9wcyBleHRlbmRzIGNkay5TdGFja1Byb3BzIHtcclxuICBkb2N1bWVudEJ1Y2tldDogczMuQnVja2V0O1xyXG4gIGRvY3VtZW50c1RhYmxlOiBkeW5hbW9kYi5UYWJsZTtcclxuICB1c2Vyc1RhYmxlOiBkeW5hbW9kYi5UYWJsZTtcclxuICBkcmFmdHNUYWJsZTogZHluYW1vZGIuVGFibGU7XHJcbiAgdGVtcGxhdGVzVGFibGU6IGR5bmFtb2RiLlRhYmxlO1xyXG4gIGdsb3NzYXJ5VGFibGU6IGR5bmFtb2RiLlRhYmxlO1xyXG59XHJcblxyXG5leHBvcnQgY2xhc3MgQ29tcHV0ZVN0YWNrIGV4dGVuZHMgY2RrLlN0YWNrIHtcclxuICBwdWJsaWMgcmVhZG9ubHkgbGFtYmRhRnVuY3Rpb25zOiB7IFtrZXk6IHN0cmluZ106IGxhbWJkYS5JRnVuY3Rpb24gfTtcclxuXHJcbiAgY29uc3RydWN0b3Ioc2NvcGU6IENvbnN0cnVjdCwgaWQ6IHN0cmluZywgcHJvcHM6IENvbXB1dGVTdGFja1Byb3BzKSB7XHJcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcclxuXHJcbiAgICB0aGlzLmxhbWJkYUZ1bmN0aW9ucyA9IHt9O1xyXG5cclxuICAgIGNvbnN0IGRlcHNMb2NrRmlsZVBhdGggPSBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vLi4vcGFja2FnZS1sb2NrLmpzb24nKTtcclxuXHJcbiAgICAvLyBVcGxvYWQgSGFuZGxlclxyXG4gICAgY29uc3QgdXBsb2FkSGFuZGxlciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnVXBsb2FkSGFuZGxlcicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXHJcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kb2N1bWVudC1wcm9jZXNzb3IvdXBsb2FkLWhhbmRsZXIvaW5kZXgudHMnKSxcclxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxyXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxyXG4gICAgICBlbnZpcm9ubWVudDoge1xyXG4gICAgICAgIERPQ1VNRU5UU19UQUJMRTogcHJvcHMuZG9jdW1lbnRzVGFibGUudGFibGVOYW1lLFxyXG4gICAgICAgIERPQ1VNRU5UX0JVQ0tFVDogcHJvcHMuZG9jdW1lbnRCdWNrZXQuYnVja2V0TmFtZSxcclxuICAgICAgfSxcclxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLnNlY29uZHMoMzApLFxyXG4gICAgICBtZW1vcnlTaXplOiA1MTIsXHJcbiAgICB9KTtcclxuXHJcbiAgICBwcm9wcy5kb2N1bWVudEJ1Y2tldC5ncmFudFJlYWRXcml0ZSh1cGxvYWRIYW5kbGVyKTtcclxuICAgIHByb3BzLmRvY3VtZW50c1RhYmxlLmdyYW50UmVhZFdyaXRlRGF0YSh1cGxvYWRIYW5kbGVyKTtcclxuXHJcbiAgICB0aGlzLmxhbWJkYUZ1bmN0aW9uc1sndXBsb2FkSGFuZGxlciddID0gdXBsb2FkSGFuZGxlcjtcclxuXHJcbiAgICAvLyBUZXh0cmFjdCBQcm9jZXNzb3JcclxuICAgIGNvbnN0IHRleHRyYWN0UHJvY2Vzc29yID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdUZXh0cmFjdFByb2Nlc3NvcicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXHJcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kb2N1bWVudC1wcm9jZXNzb3IvdGV4dHJhY3QtcHJvY2Vzc29yL2luZGV4LnRzJyksXHJcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcclxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcclxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLm1pbnV0ZXMoNSksXHJcbiAgICAgIG1lbW9yeVNpemU6IDEwMjQsXHJcbiAgICB9KTtcclxuXHJcbiAgICBwcm9wcy5kb2N1bWVudEJ1Y2tldC5ncmFudFJlYWQodGV4dHJhY3RQcm9jZXNzb3IpO1xyXG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ3RleHRyYWN0UHJvY2Vzc29yJ10gPSB0ZXh0cmFjdFByb2Nlc3NvcjtcclxuXHJcbiAgICAvLyBDb250cmFkaWN0aW9uIEFuYWx5emVyXHJcbiAgICBjb25zdCBjb250cmFkaWN0aW9uQW5hbHl6ZXIgPSBuZXcgTm9kZWpzRnVuY3Rpb24odGhpcywgJ0NvbnRyYWRpY3Rpb25BbmFseXplcicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXHJcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9jb250cmFkaWN0aW9uLWFuYWx5emVyL2FuYWx5emUtaGFuZGxlci9pbmRleC50cycpLFxyXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXHJcbiAgICAgIGRlcHNMb2NrRmlsZVBhdGgsXHJcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDUpLFxyXG4gICAgICBtZW1vcnlTaXplOiAyMDQ4LFxyXG4gICAgfSk7XHJcblxyXG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ2NvbnRyYWRpY3Rpb25BbmFseXplciddID0gY29udHJhZGljdGlvbkFuYWx5emVyO1xyXG5cclxuICAgIC8vIExlZ2FsIFJlc2VhcmNoIEhhbmRsZXIgKFB5dGhvbilcclxuICAgIGNvbnN0IGxlZ2FsUmVzZWFyY2hIYW5kbGVyID0gbmV3IGxhbWJkYS5GdW5jdGlvbih0aGlzLCAnTGVnYWxSZXNlYXJjaEhhbmRsZXInLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLlBZVEhPTl8zXzEwLFxyXG4gICAgICBjb2RlOiBsYW1iZGEuQ29kZS5mcm9tQXNzZXQocGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvbGVnYWwtcmVzZWFyY2gvc2VhcmNoLWhhbmRsZXInKSksXHJcbiAgICAgIGhhbmRsZXI6ICdsYW1iZGFfZnVuY3Rpb24ubGFtYmRhX2hhbmRsZXInLFxyXG4gICAgICB0aW1lb3V0OiBjZGsuRHVyYXRpb24ubWludXRlcygyKSxcclxuICAgICAgbWVtb3J5U2l6ZTogMjA0OCxcclxuICAgICAgZW52aXJvbm1lbnQ6IHtcclxuICAgICAgICBLTk9XTEVER0VfQkFTRV9JRDogcHJvY2Vzcy5lbnYuS05PV0xFREdFX0JBU0VfSUQgfHwgJycsXHJcbiAgICAgICAgT1BFTlNFQVJDSF9DT0xMRUNUSU9OX0FSTjogcHJvY2Vzcy5lbnYuT1BFTlNFQVJDSF9DT0xMRUNUSU9OX0FSTiB8fCAnJyxcclxuICAgICAgICBPUEVOU0VBUkNIX1ZFQ1RPUl9JTkRFWDogcHJvY2Vzcy5lbnYuT1BFTlNFQVJDSF9WRUNUT1JfSU5ERVggfHwgJ255YXlhLWxlZ2FsLWluZGV4JyxcclxuICAgICAgICBMRUdBTF9CVUNLRVRfTkFNRTogcHJvY2Vzcy5lbnYuTEVHQUxfQlVDS0VUX05BTUUgfHwgJ255YXlhLWxlZ2FsLWtiJyxcclxuICAgICAgfSxcclxuICAgIH0pO1xyXG5cclxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydsZWdhbFJlc2VhcmNoSGFuZGxlciddID0gbGVnYWxSZXNlYXJjaEhhbmRsZXI7XHJcblxyXG4gICAgLy8gRHJhZnQgR2VuZXJhdG9yXHJcbiAgICBjb25zdCBkcmFmdEdlbmVyYXRvciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnRHJhZnRHZW5lcmF0b3InLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxyXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvZHJhZnQtZ2VuZXJhdG9yL2RyYWZ0LWhhbmRsZXIvaW5kZXgudHMnKSxcclxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxyXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxyXG4gICAgICB0aW1lb3V0OiBjZGsuRHVyYXRpb24ubWludXRlcygzKSxcclxuICAgICAgbWVtb3J5U2l6ZTogMjA0OCxcclxuICAgIH0pO1xyXG5cclxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydkcmFmdEdlbmVyYXRvciddID0gZHJhZnRHZW5lcmF0b3I7XHJcblxyXG4gICAgLy8gVHJhbnNsYXRpb24gSGFuZGxlclxyXG4gICAgY29uc3QgdHJhbnNsYXRpb25IYW5kbGVyID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdUcmFuc2xhdGlvbkhhbmRsZXInLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxyXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvdHJhbnNsYXRpb24vdHJhbnNsYXRlLWhhbmRsZXIvaW5kZXgudHMnKSxcclxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxyXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxyXG4gICAgICB0aW1lb3V0OiBjZGsuRHVyYXRpb24ubWludXRlcygyKSxcclxuICAgICAgbWVtb3J5U2l6ZTogMTAyNCxcclxuICAgIH0pO1xyXG5cclxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWyd0cmFuc2xhdGlvbkhhbmRsZXInXSA9IHRyYW5zbGF0aW9uSGFuZGxlcjtcclxuXHJcbiAgICAvLyBEcmFmdCBTdG9yYWdlIEhhbmRsZXJcclxuICAgIGNvbnN0IGRyYWZ0U3RvcmFnZUhhbmRsZXIgPSBuZXcgTm9kZWpzRnVuY3Rpb24odGhpcywgJ0RyYWZ0U3RvcmFnZUhhbmRsZXInLCB7XHJcbiAgICAgIHJ1bnRpbWU6IGxhbWJkYS5SdW50aW1lLk5PREVKU18xOF9YLFxyXG4gICAgICBlbnRyeTogcGF0aC5qb2luKF9fZGlybmFtZSwgJy4uLy4uL2xhbWJkYS1mdW5jdGlvbnMvZHJhZnQtZ2VuZXJhdG9yL2RyYWZ0LXN0b3JhZ2UvaW5kZXgudHMnKSxcclxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxyXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxyXG4gICAgICBlbnZpcm9ubWVudDoge1xyXG4gICAgICAgIERSQUZUU19UQUJMRTogcHJvcHMuZHJhZnRzVGFibGUudGFibGVOYW1lLFxyXG4gICAgICAgIERSQUZUU19CVUNLRVQ6IHByb3BzLmRvY3VtZW50QnVja2V0LmJ1Y2tldE5hbWUsXHJcbiAgICAgIH0sXHJcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDIpLFxyXG4gICAgICBtZW1vcnlTaXplOiA1MTIsXHJcbiAgICB9KTtcclxuXHJcbiAgICBwcm9wcy5kb2N1bWVudEJ1Y2tldC5ncmFudFJlYWRXcml0ZShkcmFmdFN0b3JhZ2VIYW5kbGVyKTtcclxuICAgIHByb3BzLmRyYWZ0c1RhYmxlLmdyYW50UmVhZFdyaXRlRGF0YShkcmFmdFN0b3JhZ2VIYW5kbGVyKTtcclxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydkcmFmdFN0b3JhZ2VIYW5kbGVyJ10gPSBkcmFmdFN0b3JhZ2VIYW5kbGVyO1xyXG5cclxuICAgIC8vIFRlbXBsYXRlIE1hbmFnZXIgSGFuZGxlclxyXG4gICAgY29uc3QgdGVtcGxhdGVNYW5hZ2VySGFuZGxlciA9IG5ldyBOb2RlanNGdW5jdGlvbih0aGlzLCAnVGVtcGxhdGVNYW5hZ2VySGFuZGxlcicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXHJcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kcmFmdC1nZW5lcmF0b3IvdGVtcGxhdGUtbWFuYWdlci9pbmRleC50cycpLFxyXG4gICAgICBoYW5kbGVyOiAnaGFuZGxlcicsXHJcbiAgICAgIGRlcHNMb2NrRmlsZVBhdGgsXHJcbiAgICAgIGVudmlyb25tZW50OiB7XHJcbiAgICAgICAgVEVNUExBVEVTX1RBQkxFOiBwcm9wcy50ZW1wbGF0ZXNUYWJsZS50YWJsZU5hbWUsXHJcbiAgICAgIH0sXHJcbiAgICAgIHRpbWVvdXQ6IGNkay5EdXJhdGlvbi5taW51dGVzKDEpLFxyXG4gICAgICBtZW1vcnlTaXplOiAyNTYsXHJcbiAgICB9KTtcclxuXHJcbiAgICBwcm9wcy50ZW1wbGF0ZXNUYWJsZS5ncmFudFJlYWREYXRhKHRlbXBsYXRlTWFuYWdlckhhbmRsZXIpO1xyXG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ3RlbXBsYXRlTWFuYWdlckhhbmRsZXInXSA9IHRlbXBsYXRlTWFuYWdlckhhbmRsZXI7XHJcblxyXG4gICAgLy8gR2xvc3NhcnkgTWFuYWdlciBIYW5kbGVyXHJcbiAgICBjb25zdCBnbG9zc2FyeU1hbmFnZXJIYW5kbGVyID0gbmV3IE5vZGVqc0Z1bmN0aW9uKHRoaXMsICdHbG9zc2FyeU1hbmFnZXJIYW5kbGVyJywge1xyXG4gICAgICBydW50aW1lOiBsYW1iZGEuUnVudGltZS5OT0RFSlNfMThfWCxcclxuICAgICAgZW50cnk6IHBhdGguam9pbihfX2Rpcm5hbWUsICcuLi8uLi9sYW1iZGEtZnVuY3Rpb25zL3RyYW5zbGF0aW9uL2dsb3NzYXJ5LW1hbmFnZXIvaW5kZXgudHMnKSxcclxuICAgICAgaGFuZGxlcjogJ2hhbmRsZXInLFxyXG4gICAgICBkZXBzTG9ja0ZpbGVQYXRoLFxyXG4gICAgICBlbnZpcm9ubWVudDoge1xyXG4gICAgICAgIEdMT1NTQVJZX1RBQkxFOiBwcm9wcy5nbG9zc2FyeVRhYmxlLnRhYmxlTmFtZSxcclxuICAgICAgfSxcclxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLm1pbnV0ZXMoMSksXHJcbiAgICAgIG1lbW9yeVNpemU6IDI1NixcclxuICAgIH0pO1xyXG5cclxuICAgIHByb3BzLmdsb3NzYXJ5VGFibGUuZ3JhbnRSZWFkRGF0YShnbG9zc2FyeU1hbmFnZXJIYW5kbGVyKTtcclxuICAgIHRoaXMubGFtYmRhRnVuY3Rpb25zWydnbG9zc2FyeU1hbmFnZXJIYW5kbGVyJ10gPSBnbG9zc2FyeU1hbmFnZXJIYW5kbGVyO1xyXG5cclxuICAgIC8vIE9wZW5TZWFyY2ggSW5kZXhlciBIYW5kbGVyXHJcbiAgICBjb25zdCBvcGVuc2VhcmNoSW5kZXhlckhhbmRsZXIgPSBuZXcgTm9kZWpzRnVuY3Rpb24odGhpcywgJ09wZW5TZWFyY2hJbmRleGVySGFuZGxlcicsIHtcclxuICAgICAgcnVudGltZTogbGFtYmRhLlJ1bnRpbWUuTk9ERUpTXzE4X1gsXHJcbiAgICAgIGVudHJ5OiBwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vLi4vbGFtYmRhLWZ1bmN0aW9ucy9kb2N1bWVudC1wcm9jZXNzb3Ivb3BlbnNlYXJjaC1pbmRleGVyL2luZGV4LnRzJyksXHJcbiAgICAgIGhhbmRsZXI6ICdoYW5kbGVyJyxcclxuICAgICAgZGVwc0xvY2tGaWxlUGF0aCxcclxuICAgICAgZW52aXJvbm1lbnQ6IHtcclxuICAgICAgICBET0NVTUVOVFNfVEFCTEU6IHByb3BzLmRvY3VtZW50c1RhYmxlLnRhYmxlTmFtZSxcclxuICAgICAgfSxcclxuICAgICAgdGltZW91dDogY2RrLkR1cmF0aW9uLm1pbnV0ZXMoNSksXHJcbiAgICAgIG1lbW9yeVNpemU6IDUxMixcclxuICAgIH0pO1xyXG5cclxuICAgIHByb3BzLmRvY3VtZW50c1RhYmxlLmdyYW50UmVhZFdyaXRlRGF0YShvcGVuc2VhcmNoSW5kZXhlckhhbmRsZXIpO1xyXG4gICAgdGhpcy5sYW1iZGFGdW5jdGlvbnNbJ29wZW5zZWFyY2hJbmRleGVySGFuZGxlciddID0gb3BlbnNlYXJjaEluZGV4ZXJIYW5kbGVyO1xyXG4gIH1cclxufVxyXG4iXX0=