import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { WebmailCertificateStack } from '../lib/webmail-certificate-stack';

describe('Webmail Certificate Stack', () => {
  test('creates a DNS-validated certificate for the CloudFront hostname', () => {
    const app = new cdk.App({
      context: {
        'hosted-zone:account=123456789012:domainName=test.example.com:region=us-east-1': {
          Id: '/hostedzone/Z123456789',
          Name: 'test.example.com.',
        },
      },
    });
    const stack = new WebmailCertificateStack(app, 'TestCertificateStack', {
      env: {
        account: '123456789012',
        region: 'us-east-1',
      },
      domain: 'test.example.com',
    });

    Template.fromStack(stack).hasResourceProperties('AWS::CertificateManager::Certificate', {
      DomainName: 'webmail.test.example.com',
      ValidationMethod: 'DNS',
    });
  });
});
