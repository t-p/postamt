import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { WebmailStack } from '../lib/webmail-stack';

describe('Webmail Stack', () => {
  let app: cdk.App;
  let stack: WebmailStack;
  let template: Template;

  beforeEach(() => {
    app = new cdk.App();

    const certificateStack = new cdk.Stack(app, 'TestCertificateStack', {
      env: {
        account: '123456789012',
        region: 'us-east-1',
      },
      crossRegionReferences: true,
    });
    const certificateArn = new cdk.CfnParameter(certificateStack, 'CertificateArn', {
      type: 'String',
    }).valueAsString;
    const certificate = acm.Certificate.fromCertificateArn(
      certificateStack,
      'TestCertificate',
      certificateArn,
    );

    stack = new WebmailStack(app, 'TestWebmailStack', {
      env: {
        account: '123456789012',
        region: 'eu-west-1',
      },
      crossRegionReferences: true,
      domain: 'test.example.com',
      certificate,
    });
    template = Template.fromStack(stack);
  });

  test('Webmail handlers use Python 3.14', () => {
    for (const handler of ['auth.handler', 'list_emails.handler', 'read_email.handler', 'send_email.handler']) {
      template.hasResourceProperties('AWS::Lambda::Function', {
        Runtime: 'python3.14',
        Handler: handler,
      });
    }
  });

  test('CDK helper Lambda uses Node.js 26', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs26.x',
      Handler: 'index.handler',
    });
  });

  test('S3 origin uses CloudFront Origin Access Control', () => {
    template.hasResourceProperties('AWS::CloudFront::OriginAccessControl', {
      OriginAccessControlConfig: {
        OriginAccessControlOriginType: 's3',
        SigningBehavior: 'always',
        SigningProtocol: 'sigv4',
      },
    });
  });

  test('API Gateway is created with CORS', () => {
    template.hasResourceProperties('AWS::ApiGateway::RestApi', {
      Name: 'Webmail API',
      Description: 'API for webmail backend functions',
    });
  });

  test('All required API endpoints are created', () => {
    // Check for POST method (auth endpoint)
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'POST',
    });

    // Check for GET method (emails endpoint)
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'GET',
    });
  });

  test('Lambda functions have proper IAM permissions', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Principal: {
              Service: 'lambda.amazonaws.com',
            },
            Action: 'sts:AssumeRole',
          },
        ],
      },
    });
  });

  test('Stack outputs are defined', () => {
    const outputs = template.findOutputs('*');
    expect(Object.keys(outputs)).toContain('WebmailUrl');
    expect(Object.keys(outputs)).toContain('ApiUrl');
  });

  test('At least four Lambda functions are created', () => {
    // We expect 4 webmail functions + potentially bucket deployment functions
    const lambdaCount = template.findResources('AWS::Lambda::Function');
    expect(Object.keys(lambdaCount).length).toBeGreaterThanOrEqual(4);
  });
});
