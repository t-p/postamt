import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';

export interface WebmailCertificateStackProps extends cdk.StackProps {
  domain: string;
}

export class WebmailCertificateStack extends cdk.Stack {
  public readonly certificate: acm.ICertificate;

  constructor(scope: Construct, id: string, props: WebmailCertificateStackProps) {
    super(scope, id, props);

    const hostedZone = route53.HostedZone.fromLookup(this, 'HostedZone', {
      domainName: props.domain,
    });

    this.certificate = new acm.Certificate(this, 'WebmailCertificate', {
      domainName: `webmail.${props.domain}`,
      validation: acm.CertificateValidation.fromDns(hostedZone),
    });
  }
}
