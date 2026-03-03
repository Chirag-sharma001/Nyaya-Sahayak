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
exports.AiStack = void 0;
const cdk = __importStar(require("aws-cdk-lib"));
const iam = __importStar(require("aws-cdk-lib/aws-iam"));
const oss = __importStar(require("aws-cdk-lib/aws-opensearchserverless"));
const s3 = __importStar(require("aws-cdk-lib/aws-s3"));
class AiStack extends cdk.Stack {
    constructor(scope, id, props) {
        super(scope, id, props);
        const legalBucketName = 'nyaya-legal-kb';
        const legalBucket = s3.Bucket.fromBucketName(this, 'LegalKbBucket', legalBucketName);
        // OpenSearch Serverless vector collection for Bedrock Knowledge Bases
        const collectionName = 'nyaya-legal-vectors';
        const encryptionPolicy = new oss.CfnSecurityPolicy(this, 'AossEncryptionPolicy', {
            name: 'nyaya-legal-encryption',
            type: 'encryption',
            policy: JSON.stringify({
                Rules: [{ ResourceType: 'collection', Resource: [`collection/${collectionName}`] }],
                AWSOwnedKey: true,
            }),
        });
        const networkPolicy = new oss.CfnSecurityPolicy(this, 'AossNetworkPolicy', {
            name: 'nyaya-legal-network',
            type: 'network',
            policy: JSON.stringify([
                {
                    Rules: [
                        { ResourceType: 'collection', Resource: [`collection/${collectionName}`] },
                        { ResourceType: 'dashboard', Resource: [`collection/${collectionName}`] },
                    ],
                    AllowFromPublic: true,
                },
            ]),
        });
        const collection = new oss.CfnCollection(this, 'NyayaLegalVectorCollection', {
            name: collectionName,
            type: 'VECTORSEARCH',
            description: 'Vector collection for Nyaya-Sahayak legal knowledge bases',
        });
        collection.addDependency(encryptionPolicy);
        collection.addDependency(networkPolicy);
        // IAM role for Bedrock Knowledge Base to read S3 + write/read vectors
        const kbRole = new iam.Role(this, 'BedrockKnowledgeBaseRole', {
            roleName: 'NyayaBedrockKnowledgeBaseRole',
            assumedBy: new iam.CompositePrincipal(new iam.ServicePrincipal('bedrock.amazonaws.com'), new iam.AccountPrincipal(cdk.Aws.ACCOUNT_ID)),
            description: 'Service role for Amazon Bedrock Knowledge Base ingestion and retrieval',
        });
        legalBucket.grantRead(kbRole);
        const embeddingModelArn = cdk.Fn.sub('arn:${AWS::Partition}:bedrock:${AWS::Region}::foundation-model/amazon.titan-embed-text-v1');
        kbRole.addToPolicy(new iam.PolicyStatement({
            actions: ['bedrock:InvokeModel'],
            resources: [embeddingModelArn],
        }));
        kbRole.addToPolicy(new iam.PolicyStatement({
            actions: ['aoss:APIAccessAll'],
            resources: ['*'],
        }));
        const dataAccessPolicy = new oss.CfnAccessPolicy(this, 'AossDataAccessPolicy', {
            name: 'nyaya-legal-data-access',
            type: 'data',
            policy: JSON.stringify([
                {
                    Description: 'Access policy for Bedrock Knowledge Base to manage vector index',
                    Rules: [
                        {
                            ResourceType: 'collection',
                            Resource: [`collection/${collectionName}`],
                            Permission: [
                                'aoss:CreateCollectionItems',
                                'aoss:DeleteCollectionItems',
                                'aoss:UpdateCollectionItems',
                                'aoss:DescribeCollectionItems',
                            ],
                        },
                        {
                            ResourceType: 'index',
                            Resource: [`index/${collectionName}/*`],
                            Permission: [
                                'aoss:CreateIndex',
                                'aoss:DeleteIndex',
                                'aoss:UpdateIndex',
                                'aoss:DescribeIndex',
                                'aoss:ReadDocument',
                                'aoss:WriteDocument',
                            ],
                        },
                    ],
                    Principal: [kbRole.roleArn, cdk.Fn.sub('arn:${AWS::Partition}:iam::${AWS::AccountId}:root')],
                },
            ]),
        });
        dataAccessPolicy.addDependency(collection);
        // IMPORTANT:
        // Bedrock Knowledge Base creation fails if the OpenSearch index doesn't exist yet.
        // We deploy OpenSearch Serverless + role/policies first. After creating the index,
        // re-deploy with `-c enableBedrockKb=true` to create the Knowledge Base + data sources.
        const enableBedrockKb = this.node.tryGetContext('enableBedrockKb') === 'true';
        const vectorIndexName = 'nyaya-legal-index';
        new cdk.CfnOutput(this, 'VectorIndexName', { value: vectorIndexName });
        if (enableBedrockKb) {
            const knowledgeBase = new cdk.CfnResource(this, 'NyayaLegalKnowledgeBase', {
                type: 'AWS::Bedrock::KnowledgeBase',
                properties: {
                    Name: 'nyaya-legal-kb',
                    Description: 'Nyaya-Sahayak legal corpus (Constitution, BNS, BNSS)',
                    RoleArn: kbRole.roleArn,
                    KnowledgeBaseConfiguration: {
                        Type: 'VECTOR',
                        VectorKnowledgeBaseConfiguration: {
                            EmbeddingModelArn: embeddingModelArn,
                        },
                    },
                    StorageConfiguration: {
                        Type: 'OPENSEARCH_SERVERLESS',
                        OpensearchServerlessConfiguration: {
                            CollectionArn: collection.attrArn,
                            VectorIndexName: vectorIndexName,
                            FieldMapping: {
                                VectorField: 'vector',
                                TextField: 'text',
                                MetadataField: 'metadata',
                            },
                        },
                    },
                },
            });
            knowledgeBase.addDependency(dataAccessPolicy);
            const constitutionDataSource = new cdk.CfnResource(this, 'NyayaConstitutionDataSource', {
                type: 'AWS::Bedrock::DataSource',
                properties: {
                    KnowledgeBaseId: knowledgeBase.ref,
                    Name: 'nyaya-constitution-s3',
                    Description: 'S3 source for Constitution PDF',
                    DataSourceConfiguration: {
                        Type: 'S3',
                        S3Configuration: {
                            BucketArn: legalBucket.bucketArn,
                            InclusionPrefixes: ['constitution/constitution.pdf'],
                        },
                    },
                },
            });
            constitutionDataSource.addDependency(knowledgeBase);
            const bnsDataSource = new cdk.CfnResource(this, 'NyayaBnsDataSource', {
                type: 'AWS::Bedrock::DataSource',
                properties: {
                    KnowledgeBaseId: knowledgeBase.ref,
                    Name: 'nyaya-bns-s3',
                    Description: 'S3 source for BNS PDF',
                    DataSourceConfiguration: {
                        Type: 'S3',
                        S3Configuration: {
                            BucketArn: legalBucket.bucketArn,
                            InclusionPrefixes: ['bns/bns.pdf'],
                        },
                    },
                },
            });
            bnsDataSource.addDependency(knowledgeBase);
            const bnssDataSource = new cdk.CfnResource(this, 'NyayaBnssDataSource', {
                type: 'AWS::Bedrock::DataSource',
                properties: {
                    KnowledgeBaseId: knowledgeBase.ref,
                    Name: 'nyaya-bnss-s3',
                    Description: 'S3 source for BNSS PDF',
                    DataSourceConfiguration: {
                        Type: 'S3',
                        S3Configuration: {
                            BucketArn: legalBucket.bucketArn,
                            InclusionPrefixes: ['bnss/BNSS.pdf'],
                        },
                    },
                },
            });
            bnssDataSource.addDependency(knowledgeBase);
            new cdk.CfnOutput(this, 'BedrockKnowledgeBaseId', { value: knowledgeBase.ref });
            new cdk.CfnOutput(this, 'BedrockConstitutionDataSourceId', { value: constitutionDataSource.ref });
            new cdk.CfnOutput(this, 'BedrockBnsDataSourceId', { value: bnsDataSource.ref });
            new cdk.CfnOutput(this, 'BedrockBnssDataSourceId', { value: bnssDataSource.ref });
        }
        new cdk.CfnOutput(this, 'LegalKbBucketName', { value: legalBucketName });
        new cdk.CfnOutput(this, 'AossCollectionArn', { value: collection.attrArn });
        new cdk.CfnOutput(this, 'AossCollectionEndpoint', { value: collection.attrCollectionEndpoint });
        new cdk.CfnOutput(this, 'BedrockKnowledgeBaseRoleArn', { value: kbRole.roleArn });
    }
}
exports.AiStack = AiStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYWktc3RhY2suanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJhaS1zdGFjay50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSxpREFBbUM7QUFDbkMseURBQTJDO0FBQzNDLDBFQUE0RDtBQUM1RCx1REFBeUM7QUFHekMsTUFBYSxPQUFRLFNBQVEsR0FBRyxDQUFDLEtBQUs7SUFDcEMsWUFBWSxLQUFnQixFQUFFLEVBQVUsRUFBRSxLQUFzQjtRQUM5RCxLQUFLLENBQUMsS0FBSyxFQUFFLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV4QixNQUFNLGVBQWUsR0FBRyxnQkFBZ0IsQ0FBQztRQUN6QyxNQUFNLFdBQVcsR0FBRyxFQUFFLENBQUMsTUFBTSxDQUFDLGNBQWMsQ0FBQyxJQUFJLEVBQUUsZUFBZSxFQUFFLGVBQWUsQ0FBQyxDQUFDO1FBRXJGLHNFQUFzRTtRQUN0RSxNQUFNLGNBQWMsR0FBRyxxQkFBcUIsQ0FBQztRQUU3QyxNQUFNLGdCQUFnQixHQUFHLElBQUksR0FBRyxDQUFDLGlCQUFpQixDQUFDLElBQUksRUFBRSxzQkFBc0IsRUFBRTtZQUMvRSxJQUFJLEVBQUUsd0JBQXdCO1lBQzlCLElBQUksRUFBRSxZQUFZO1lBQ2xCLE1BQU0sRUFBRSxJQUFJLENBQUMsU0FBUyxDQUFDO2dCQUNyQixLQUFLLEVBQUUsQ0FBQyxFQUFFLFlBQVksRUFBRSxZQUFZLEVBQUUsUUFBUSxFQUFFLENBQUMsY0FBYyxjQUFjLEVBQUUsQ0FBQyxFQUFFLENBQUM7Z0JBQ25GLFdBQVcsRUFBRSxJQUFJO2FBQ2xCLENBQUM7U0FDSCxDQUFDLENBQUM7UUFFSCxNQUFNLGFBQWEsR0FBRyxJQUFJLEdBQUcsQ0FBQyxpQkFBaUIsQ0FBQyxJQUFJLEVBQUUsbUJBQW1CLEVBQUU7WUFDekUsSUFBSSxFQUFFLHFCQUFxQjtZQUMzQixJQUFJLEVBQUUsU0FBUztZQUNmLE1BQU0sRUFBRSxJQUFJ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QUUsVUFBVSxDQUFDLHNCQUFzQixFQUFFLENBQUMsQ0FBQztRQUNoRyxJQUFJLEdBQUcsQ0FBQyxTQUFTLENBQUMsSUFBSSxFQUFFLDZCQUE2QixFQUFFLEVBQUUsS0FBSyxFQUFFLE1BQU0sQ0FBQyxPQUFPLEVBQUUsQ0FBQyxDQUFDO0lBQ3BGLENBQUM7Q0FDRjtBQTlNRCwwQkE4TUMiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgKiBhcyBjZGsgZnJvbSAnYXdzLWNkay1saWInO1xyXG5pbXBvcnQgKiBhcyBpYW0gZnJvbSAnYXdzLWNkay1saWIvYXdzLWlhbSc7XHJcbmltcG9ydCAqIGFzIG9zcyBmcm9tICdhd3MtY2RrLWxpYi9hd3Mtb3BlbnNlYXJjaHNlcnZlcmxlc3MnO1xyXG5pbXBvcnQgKiBhcyBzMyBmcm9tICdhd3MtY2RrLWxpYi9hd3MtczMnO1xyXG5pbXBvcnQgeyBDb25zdHJ1Y3QgfSBmcm9tICdjb25zdHJ1Y3RzJztcclxuXHJcbmV4cG9ydCBjbGFzcyBBaVN0YWNrIGV4dGVuZHMgY2RrLlN0YWNrIHtcclxuICBjb25zdHJ1Y3RvcihzY29wZTogQ29uc3RydWN0LCBpZDogc3RyaW5nLCBwcm9wcz86IGNkay5TdGFja1Byb3BzKSB7XHJcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcclxuXHJcbiAgICBjb25zdCBsZWdhbEJ1Y2tldE5hbWUgPSAnbnlheWEtbGVnYWwta2InO1xyXG4gICAgY29uc3QgbGVnYWxCdWNrZXQgPSBzMy5CdWNrZXQuZnJvbUJ1Y2tldE5hbWUodGhpcywgJ0xlZ2FsS2JCdWNrZXQnLCBsZWdhbEJ1Y2tldE5hbWUpO1xyXG5cclxuICAgIC8vIE9wZW5TZWFyY2ggU2VydmVybGVzcyB2ZWN0b3IgY29sbGVjdGlvbiBmb3IgQmVkcm9jayBLbm93bGVkZ2UgQmFzZXNcclxuICAgIGNvbnN0IGNvbGxlY3Rpb25OYW1lID0gJ255YXlhLWxlZ2FsLXZlY3RvcnMnO1xyXG5cclxuICAgIGNvbnN0IGVuY3J5cHRpb25Qb2xpY3kgPSBuZXcgb3NzLkNmblNlY3VyaXR5UG9saWN5KHRoaXMsICdBb3NzRW5jcnlwdGlvblBvbGljeScsIHtcclxuICAgICAgbmFtZTogJ255YXlhLWxlZ2FsLWVuY3J5cHRpb24nLFxyXG4gICAgICB0eXBlOiAnZW5jcnlwdGlvbicsXHJcbiAgICAgIHBvbGljeTogSlNPTi5zdHJpbmdpZnkoe1xyXG4gICAgICAgIFJ1bGVzOiBbeyBSZXNvdXJjZVR5cGU6ICdjb2xsZWN0aW9uJywgUmVzb3VyY2U6IFtgY29sbGVjdGlvbi8ke2NvbGxlY3Rpb25OYW1lfWBdIH1dLFxyXG4gICAgICAgIEFXU093bmVkS2V5OiB0cnVlLFxyXG4gICAgICB9KSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IG5ldHdvcmtQb2xpY3kgPSBuZXcgb3NzLkNmblNlY3VyaXR5UG9saWN5KHRoaXMsICdBb3NzTmV0d29ya1BvbGljeScsIHtcclxuICAgICAgbmFtZTogJ255YXlhLWxlZ2FsLW5ldHdvcmsnLFxyXG4gICAgICB0eXBlOiAnbmV0d29yaycsXHJcbiAgICAgIHBvbGljeTogSlNPTi5zdHJpbmdpZnkoW1xyXG4gICAgICAgIHtcclxuICAgICAgICAgIFJ1bGVzOiBbXHJcbiAgICAgICAgICAgIHsgUmVzb3VyY2VUeXBlOiAnY29sbGVjdGlvbicsIFJlc291cmNlOiBbYGNvbGxlY3Rpb24vJHtjb2xsZWN0aW9uTmFtZX1gXSB9LFxyXG4gICAgICAgICAgICB7IFJlc291cmNlVHlwZTogJ2Rhc2hib2FyZCcsIFJlc291cmNlOiBbYGNvbGxlY3Rpb24vJHtjb2xsZWN0aW9uTmFtZX1gXSB9LFxyXG4gICAgICAgICAgXSxcclxuICAgICAgICAgIEFsbG93RnJvbVB1YmxpYzogdHJ1ZSxcclxuICAgICAgICB9LFxyXG4gICAgICBdKSxcclxuICAgIH0pO1xyXG5cclxuICAgIGNvbnN0IGNvbGxlY3Rpb24gPSBuZXcgb3NzLkNmbkNvbGxlY3Rpb24odGhpcywgJ055YXlhTGVnYWxWZWN0b3JDb2xsZWN0aW9uJywge1xyXG4gICAgICBuYW1lOiBjb2xsZWN0aW9uTmFtZSxcclxuICAgICAgdHlwZTogJ1ZFQ1RPUlNFQVJDSCcsXHJcbiAgICAgIGRlc2NyaXB0aW9uOiAnVmVjdG9yIGNvbGxlY3Rpb24gZm9yIE55YXlhLVNhaGF5YWsgbGVnYWwga25vd2xlZGdlIGJhc2VzJyxcclxuICAgIH0pO1xyXG4gICAgY29sbGVjdGlvbi5hZGREZXBlbmRlbmN5KGVuY3J5cHRpb25Qb2xpY3kpO1xyXG4gICAgY29sbGVjdGlvbi5hZGREZXBlbmRlbmN5KG5ldHdvcmtQb2xpY3kpO1xyXG5cclxuICAgIC8vIElBTSByb2xlIGZvciBCZWRyb2NrIEtub3dsZWRnZSBCYXNlIHRvIHJlYWQgUzMgKyB3cml0ZS9yZWFkIHZlY3RvcnNcclxuICAgIGNvbnN0IGtiUm9sZSA9IG5ldyBpYW0uUm9sZSh0aGlzLCAnQmVkcm9ja0tub3dsZWRnZUJhc2VSb2xlJywge1xyXG4gICAgICByb2xlTmFtZTogJ055YXlhQmVkcm9ja0tub3dsZWRnZUJhc2VSb2xlJyxcclxuICAgICAgYXNzdW1lZEJ5OiBuZXcgaWFtLkNvbXBvc2l0ZVByaW5jaXBhbChcclxuICAgICAgICBuZXcgaWFtLlNlcnZpY2VQcmluY2lwYWwoJ2JlZHJvY2suYW1hem9uYXdzLmNvbScpLFxyXG4gICAgICAgIG5ldyBpYW0uQWNjb3VudFByaW5jaXBhbChjZGsuQXdzLkFDQ09VTlRfSUQpXHJcbiAgICAgICksXHJcbiAgICAgIGRlc2NyaXB0aW9uOiAnU2VydmljZSByb2xlIGZvciBBbWF6b24gQmVkcm9jayBLbm93bGVkZ2UgQmFzZSBpbmdlc3Rpb24gYW5kIHJldHJpZXZhbCcsXHJcbiAgICB9KTtcclxuXHJcbiAgICBsZWdhbEJ1Y2tldC5ncmFudFJlYWQoa2JSb2xlKTtcclxuXHJcbiAgICBjb25zdCBlbWJlZGRpbmdNb2RlbEFybiA9IGNkay5Gbi5zdWIoXHJcbiAgICAgICdhcm46JHtBV1M6OlBhcnRpdGlvbn06YmVkcm9jazoke0FXUzo6UmVnaW9ufTo6Zm91bmRhdGlvbi1tb2RlbC9hbWF6b24udGl0YW4tZW1iZWQtdGV4dC12MSdcclxuICAgICk7XHJcbiAgICBrYlJvbGUuYWRkVG9Qb2xpY3koXHJcbiAgICAgIG5ldyBpYW0uUG9saWN5U3RhdGVtZW50KHtcclxuICAgICAgICBhY3Rpb25zOiBbJ2JlZHJvY2s6SW52b2tlTW9kZWwnXSxcclxuICAgICAgICByZXNvdXJjZXM6IFtlbWJlZGRpbmdNb2RlbEFybl0sXHJcbiAgICAgIH0pXHJcbiAgICApO1xyXG5cclxuICAgIGtiUm9sZS5hZGRUb1BvbGljeShcclxuICAgICAgbmV3IGlhbS5Qb2xpY3lTdGF0ZW1lbnQoe1xyXG4gICAgICAgIGFjdGlvbnM6IFsnYW9zczpBUElBY2Nlc3NBbGwnXSxcclxuICAgICAgICByZXNvdXJjZXM6IFsnKiddLFxyXG4gICAgICB9KVxyXG4gICAgKTtcclxuXHJcbiAgICBjb25zdCBkYXRhQWNjZXNzUG9saWN5ID0gbmV3IG9zcy5DZm5BY2Nlc3NQb2xpY3kodGhpcywgJ0Fvc3NEYXRhQWNjZXNzUG9saWN5Jywge1xyXG4gICAgICBuYW1lOiAnbnlheWEtbGVnYWwtZGF0YS1hY2Nlc3MnLFxyXG4gICAgICB0eXBlOiAnZGF0YScsXHJcbiAgICAgIHBvbGljeTogSlNPTi5zdHJpbmdpZnkoW1xyXG4gICAgICAgIHtcclxuICAgICAgICAgIERlc2NyaXB0aW9uOiAnQWNjZXNzIHBvbGljeSBmb3IgQmVkcm9jayBLbm93bGVkZ2UgQmFzZSB0byBtYW5hZ2UgdmVjdG9yIGluZGV4JyxcclxuICAgICAgICAgIFJ1bGVzOiBbXHJcbiAgICAgICAgICAgIHtcclxuICAgICAgICAgICAgICBSZXNvdXJjZVR5cGU6ICdjb2xsZWN0aW9uJyxcclxuICAgICAgICAgICAgICBSZXNvdXJjZTogW2Bjb2xsZWN0aW9uLyR7Y29sbGVjdGlvbk5hbWV9YF0sXHJcbiAgICAgICAgICAgICAgUGVybWlzc2lvbjogW1xyXG4gICAgICAgICAgICAgICAgJ2Fvc3M6Q3JlYXRlQ29sbGVjdGlvbkl0ZW1zJyxcclxuICAgICAgICAgICAgICAgICdhb3NzOkRlbGV0ZUNvbGxlY3Rpb25JdGVtcycsXHJcbiAgICAgICAgICAgICAgICAnYW9zczpVcGRhdGVDb2xsZWN0aW9uSXRlbXMnLFxyXG4gICAgICAgICAgICAgICAgJ2Fvc3M6RGVzY3JpYmVDb2xsZWN0aW9uSXRlbXMnLFxyXG4gICAgICAgICAgICAgIF0sXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgIHtcclxuICAgICAgICAgICAgICBSZXNvdXJjZVR5cGU6ICdpbmRleCcsXHJcbiAgICAgICAgICAgICAgUmVzb3VyY2U6IFtgaW5kZXgvJHtjb2xsZWN0aW9uTmFtZX0vKmBdLFxyXG4gICAgICAgICAgICAgIFBlcm1pc3Npb246IFtcclxuICAgICAgICAgICAgICAgICdhb3NzOkNyZWF0ZUluZGV4JyxcclxuICAgICAgICAgICAgICAgICdhb3NzOkRlbGV0ZUluZGV4JyxcclxuICAgICAgICAgICAgICAgICdhb3NzOlVwZGF0ZUluZGV4JyxcclxuICAgICAgICAgICAgICAgICdhb3NzOkRlc2NyaWJlSW5kZXgnLFxyXG4gICAgICAgICAgICAgICAgJ2Fvc3M6UmVhZERvY3VtZW50JyxcclxuICAgICAgICAgICAgICAgICdhb3NzOldyaXRlRG9jdW1lbnQnLFxyXG4gICAgICAgICAgICAgIF0sXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICBdLFxyXG4gICAgICAgICAgUHJpbmNpcGFsOiBba2JSb2xlLnJvbGVBcm4sIGNkay5Gbi5zdWIoJ2Fybjoke0FXUzo6UGFydGl0aW9ufTppYW06OiR7QVdTOjpBY2NvdW50SWR9OnJvb3QnKV0sXHJcbiAgICAgICAgfSxcclxuICAgICAgXSksXHJcbiAgICB9KTtcclxuICAgIGRhdGFBY2Nlc3NQb2xpY3kuYWRkRGVwZW5kZW5jeShjb2xsZWN0aW9uKTtcclxuXHJcbiAgICAvLyBJTVBPUlRBTlQ6XHJcbiAgICAvLyBCZWRyb2NrIEtub3dsZWRnZSBCYXNlIGNyZWF0aW9uIGZhaWxzIGlmIHRoZSBPcGVuU2VhcmNoIGluZGV4IGRvZXNuJ3QgZXhpc3QgeWV0LlxyXG4gICAgLy8gV2UgZGVwbG95IE9wZW5TZWFyY2ggU2VydmVybGVzcyArIHJvbGUvcG9saWNpZXMgZmlyc3QuIEFmdGVyIGNyZWF0aW5nIHRoZSBpbmRleCxcclxuICAgIC8vIHJlLWRlcGxveSB3aXRoIGAtYyBlbmFibGVCZWRyb2NrS2I9dHJ1ZWAgdG8gY3JlYXRlIHRoZSBLbm93bGVkZ2UgQmFzZSArIGRhdGEgc291cmNlcy5cclxuICAgIGNvbnN0IGVuYWJsZUJlZHJvY2tLYiA9IHRoaXMubm9kZS50cnlHZXRDb250ZXh0KCdlbmFibGVCZWRyb2NrS2InKSA9PT0gJ3RydWUnO1xyXG5cclxuICAgIGNvbnN0IHZlY3RvckluZGV4TmFtZSA9ICdueWF5YS1sZWdhbC1pbmRleCc7XHJcbiAgICBuZXcgY2RrLkNmbk91dHB1dCh0aGlzLCAnVmVjdG9ySW5kZXhOYW1lJywgeyB2YWx1ZTogdmVjdG9ySW5kZXhOYW1lIH0pO1xyXG5cclxuICAgIGlmIChlbmFibGVCZWRyb2NrS2IpIHtcclxuICAgICAgY29uc3Qga25vd2xlZGdlQmFzZSA9IG5ldyBjZGsuQ2ZuUmVzb3VyY2UodGhpcywgJ055YXlhTGVnYWxLbm93bGVkZ2VCYXNlJywge1xyXG4gICAgICAgIHR5cGU6ICdBV1M6OkJlZHJvY2s6Oktub3dsZWRnZUJhc2UnLFxyXG4gICAgICAgIHByb3BlcnRpZXM6IHtcclxuICAgICAgICAgIE5hbWU6ICdueWF5YS1sZWdhbC1rYicsXHJcbiAgICAgICAgICBEZXNjcmlwdGlvbjogJ055YXlhLVNhaGF5YWsgbGVnYWwgY29ycHVzIChDb25zdGl0dXRpb24sIEJOUywgQk5TUyknLFxyXG4gICAgICAgICAgUm9sZUFybjoga2JSb2xlLnJvbGVBcm4sXHJcbiAgICAgICAgICBLbm93bGVkZ2VCYXNlQ29uZmlndXJhdGlvbjoge1xyXG4gICAgICAgICAgICBUeXBlOiAnVkVDVE9SJyxcclxuICAgICAgICAgICAgVmVjdG9yS25vd2xlZGdlQmFzZUNvbmZpZ3VyYXRpb246IHtcclxuICAgICAgICAgICAgICBFbWJlZGRpbmdNb2RlbEFybjogZW1iZWRkaW5nTW9kZWxBcm4sXHJcbiAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgICAgU3RvcmFnZUNvbmZpZ3VyYXRpb246IHtcclxuICAgICAgICAgICAgVHlwZTogJ09QRU5TRUFSQ0hfU0VSVkVSTEVTUycsXHJcbiAgICAgICAgICAgIE9wZW5zZWFyY2hTZXJ2ZXJsZXNzQ29uZmlndXJhdGlvbjoge1xyXG4gICAgICAgICAgICAgIENvbGxlY3Rpb25Bcm46IGNvbGxlY3Rpb24uYXR0ckFybixcclxuICAgICAgICAgICAgICBWZWN0b3JJbmRleE5hbWU6IHZlY3RvckluZGV4TmFtZSxcclxuICAgICAgICAgICAgICBGaWVsZE1hcHBpbmc6IHtcclxuICAgICAgICAgICAgICAgIFZlY3RvckZpZWxkOiAndmVjdG9yJyxcclxuICAgICAgICAgICAgICAgIFRleHRGaWVsZDogJ3RleHQnLFxyXG4gICAgICAgICAgICAgICAgTWV0YWRhdGFGaWVsZDogJ21ldGFkYXRhJyxcclxuICAgICAgICAgICAgICB9LFxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgfSxcclxuICAgICAgICB9LFxyXG4gICAgICB9KTtcclxuICAgICAga25vd2xlZGdlQmFzZS5hZGREZXBlbmRlbmN5KGRhdGFBY2Nlc3NQb2xpY3kpO1xyXG5cclxuICAgICAgY29uc3QgY29uc3RpdHV0aW9uRGF0YVNvdXJjZSA9IG5ldyBjZGsuQ2ZuUmVzb3VyY2UodGhpcywgJ055YXlhQ29uc3RpdHV0aW9uRGF0YVNvdXJjZScsIHtcclxuICAgICAgICB0eXBlOiAnQVdTOjpCZWRyb2NrOjpEYXRhU291cmNlJyxcclxuICAgICAgICBwcm9wZXJ0aWVzOiB7XHJcbiAgICAgICAgICBLbm93bGVkZ2VCYXNlSWQ6IGtub3dsZWRnZUJhc2UucmVmLFxyXG4gICAgICAgICAgTmFtZTogJ255YXlhLWNvbnN0aXR1dGlvbi1zMycsXHJcbiAgICAgICAgICBEZXNjcmlwdGlvbjogJ1MzIHNvdXJjZSBmb3IgQ29uc3RpdHV0aW9uIFBERicsXHJcbiAgICAgICAgICBEYXRhU291cmNlQ29uZmlndXJhdGlvbjoge1xyXG4gICAgICAgICAgICBUeXBlOiAnUzMnLFxyXG4gICAgICAgICAgICBTM0NvbmZpZ3VyYXRpb246IHtcclxuICAgICAgICAgICAgICBCdWNrZXRBcm46IGxlZ2FsQnVja2V0LmJ1Y2tldEFybixcclxuICAgICAgICAgICAgICBJbmNsdXNpb25QcmVmaXhlczogWydjb25zdGl0dXRpb24vY29uc3RpdHV0aW9uLnBkZiddLFxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgfSxcclxuICAgICAgICB9LFxyXG4gICAgICB9KTtcclxuICAgICAgY29uc3RpdHV0aW9uRGF0YVNvdXJjZS5hZGREZXBlbmRlbmN5KGtub3dsZWRnZUJhc2UpO1xyXG5cclxuICAgICAgY29uc3QgYm5zRGF0YVNvdXJjZSA9IG5ldyBjZGsuQ2ZuUmVzb3VyY2UodGhpcywgJ055YXlhQm5zRGF0YVNvdXJjZScsIHtcclxuICAgICAgICB0eXBlOiAnQVdTOjpCZWRyb2NrOjpEYXRhU291cmNlJyxcclxuICAgICAgICBwcm9wZXJ0aWVzOiB7XHJcbiAgICAgICAgICBLbm93bGVkZ2VCYXNlSWQ6IGtub3dsZWRnZUJhc2UucmVmLFxyXG4gICAgICAgICAgTmFtZTogJ255YXlhLWJucy1zMycsXHJcbiAgICAgICAgICBEZXNjcmlwdGlvbjogJ1MzIHNvdXJjZSBmb3IgQk5TIFBERicsXHJcbiAgICAgICAgICBEYXRhU291cmNlQ29uZmlndXJhdGlvbjoge1xyXG4gICAgICAgICAgICBUeXBlOiAnUzMnLFxyXG4gICAgICAgICAgICBTM0NvbmZpZ3VyYXRpb246IHtcclxuICAgICAgICAgICAgICBCdWNrZXRBcm46IGxlZ2FsQnVja2V0LmJ1Y2tldEFybixcclxuICAgICAgICAgICAgICBJbmNsdXNpb25QcmVmaXhlczogWydibnMvYm5zLnBkZiddLFxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgfSxcclxuICAgICAgICB9LFxyXG4gICAgICB9KTtcclxuICAgICAgYm5zRGF0YVNvdXJjZS5hZGREZXBlbmRlbmN5KGtub3dsZWRnZUJhc2UpO1xyXG5cclxuICAgICAgY29uc3QgYm5zc0RhdGFTb3VyY2UgPSBuZXcgY2RrLkNmblJlc291cmNlKHRoaXMsICdOeWF5YUJuc3NEYXRhU291cmNlJywge1xyXG4gICAgICAgIHR5cGU6ICdBV1M6OkJlZHJvY2s6OkRhdGFTb3VyY2UnLFxyXG4gICAgICAgIHByb3BlcnRpZXM6IHtcclxuICAgICAgICAgIEtub3dsZWRnZUJhc2VJZDoga25vd2xlZGdlQmFzZS5yZWYsXHJcbiAgICAgICAgICBOYW1lOiAnbnlheWEtYm5zcy1zMycsXHJcbiAgICAgICAgICBEZXNjcmlwdGlvbjogJ1MzIHNvdXJjZSBmb3IgQk5TUyBQREYnLFxyXG4gICAgICAgICAgRGF0YVNvdXJjZUNvbmZpZ3VyYXRpb246IHtcclxuICAgICAgICAgICAgVHlwZTogJ1MzJyxcclxuICAgICAgICAgICAgUzNDb25maWd1cmF0aW9uOiB7XHJcbiAgICAgICAgICAgICAgQnVja2V0QXJuOiBsZWdhbEJ1Y2tldC5idWNrZXRBcm4sXHJcbiAgICAgICAgICAgICAgSW5jbHVzaW9uUHJlZml4ZXM6IFsnYm5zcy9CTlNTLnBkZiddLFxyXG4gICAgICAgICAgICB9LFxyXG4gICAgICAgICAgfSxcclxuICAgICAgICB9LFxyXG4gICAgICB9KTtcclxuICAgICAgYm5zc0RhdGFTb3VyY2UuYWRkRGVwZW5kZW5jeShrbm93bGVkZ2VCYXNlKTtcclxuXHJcbiAgICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdCZWRyb2NrS25vd2xlZGdlQmFzZUlkJywgeyB2YWx1ZToga25vd2xlZGdlQmFzZS5yZWYgfSk7XHJcbiAgICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdCZWRyb2NrQ29uc3RpdHV0aW9uRGF0YVNvdXJjZUlkJywgeyB2YWx1ZTogY29uc3RpdHV0aW9uRGF0YVNvdXJjZS5yZWYgfSk7XHJcbiAgICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdCZWRyb2NrQm5zRGF0YVNvdXJjZUlkJywgeyB2YWx1ZTogYm5zRGF0YVNvdXJjZS5yZWYgfSk7XHJcbiAgICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdCZWRyb2NrQm5zc0RhdGFTb3VyY2VJZCcsIHsgdmFsdWU6IGJuc3NEYXRhU291cmNlLnJlZiB9KTtcclxuICAgIH1cclxuXHJcbiAgICBuZXcgY2RrLkNmbk91dHB1dCh0aGlzLCAnTGVnYWxLYkJ1Y2tldE5hbWUnLCB7IHZhbHVlOiBsZWdhbEJ1Y2tldE5hbWUgfSk7XHJcbiAgICBuZXcgY2RrLkNmbk91dHB1dCh0aGlzLCAnQW9zc0NvbGxlY3Rpb25Bcm4nLCB7IHZhbHVlOiBjb2xsZWN0aW9uLmF0dHJBcm4gfSk7XHJcbiAgICBuZXcgY2RrLkNmbk91dHB1dCh0aGlzLCAnQW9zc0NvbGxlY3Rpb25FbmRwb2ludCcsIHsgdmFsdWU6IGNvbGxlY3Rpb24uYXR0ckNvbGxlY3Rpb25FbmRwb2ludCB9KTtcclxuICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdCZWRyb2NrS25vd2xlZGdlQmFzZVJvbGVBcm4nLCB7IHZhbHVlOiBrYlJvbGUucm9sZUFybiB9KTtcclxuICB9XHJcbn1cclxuIl19