import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';

interface ApiStackProps extends cdk.StackProps {
  lambdaFunctions: { [key: string]: lambda.IFunction };
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly userPool: cognito.UserPool;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    this.userPool = new cognito.UserPool(this, 'NyayaUserPool', {
      userPoolName: 'nyaya-sahayak-users',
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: { sms: true, otp: true },
    });

    const userPoolClient = this.userPool.addClient('NyayaUserPoolClient', {
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
    });

    const authorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'NyayaAuthorizer', {
      cognitoUserPools: [this.userPool],
    });

    this.api = new apigateway.RestApi(this, 'NyayaAPI', {
      restApiName: 'Nyaya-Sahayak API',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
    });

    // Documents endpoints
    const documents = this.api.root.addResource('documents');
    documents.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['uploadHandler']), {
      authorizer,
    });
    documents.addMethod('GET', new apigateway.LambdaIntegration(props.lambdaFunctions['listDocuments']), {
      authorizer,
    });

    const documentById = documents.addResource('{documentId}');
    documentById.addMethod(
      'DELETE',
      new apigateway.LambdaIntegration(props.lambdaFunctions['deleteDocumentHandler']),
      {
        authorizer,
      },
    );
    
    const uploadUrl = documents.addResource('upload-url');
    uploadUrl.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['getUploadUrl']), {
      authorizer,
    });

    // Analysis endpoints
    const analysis = this.api.root.addResource('analysis');
    const contradictions = analysis.addResource('contradictions');
    contradictions.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['contradictionAnalyzer']), {
      authorizer,
    });

    // Research endpoints
    const research = this.api.root.addResource('research');
    const search = research.addResource('search');
    search.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['legalResearchHandler']), {
      authorizer,
    });

    // Drafts endpoints
    const drafts = this.api.root.addResource('drafts');
    drafts.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['draftGenerator']), {
      authorizer,
    });

    // Translation endpoints
    const translate = this.api.root.addResource('translate');
    translate.addMethod('POST', new apigateway.LambdaIntegration(props.lambdaFunctions['translationHandler']), {
      authorizer,
    });

    new cdk.CfnOutput(this, 'ApiUrl', { value: this.api.url });
    new cdk.CfnOutput(this, 'UserPoolId', { value: this.userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId });
  }
}
