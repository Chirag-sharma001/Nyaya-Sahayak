import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class AiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // TODO: OpenSearch Serverless collection will be created after AWS credits
    // TODO: Bedrock Knowledge Bases will be configured manually after credits
    
    // Placeholder for OpenSearch Serverless collection
    new cdk.CfnOutput(this, 'OpenSearchNote', {
      value: 'OpenSearch Serverless collection to be created after AWS credits arrive',
    });

    // Placeholder for Bedrock configuration
    new cdk.CfnOutput(this, 'BedrockNote', {
      value: 'Bedrock Knowledge Bases (IPC, BNS, Case Law) to be configured after AWS credits',
    });
  }
}
