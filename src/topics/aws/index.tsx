/** Topic: AWS for full-stack developers. Architecture, IAM, compute choices and CI access. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { ArchitectureMap } from './ArchitectureMap';
import { IamEvaluator } from './IamEvaluator';

function Mall() {
  return (
    <>
      <Analogy>
        A production app on AWS is a shopping mall: CloudFront is the kiosk at every entrance, the load balancer is the
        directory, Fargate containers are the shop staff, RDS is the warehouse, the VPC is the building’s walls, and
        IAM is the badge system deciding who opens which door.
      </Analogy>
      <ArchitectureMap />
    </>
  );
}

function Iam() {
  return (
    <>
      <Analogy>
        IAM is a badge system with three rules: a “no” sign on a door always wins; otherwise you need someone to have
        said “yes”; and building-wide rules (SCPs) and your badge’s ceiling (boundary) can cap any “yes”.
      </Analogy>
      <IamEvaluator />
      <CodeBlock
        label="JSON · a least-privilege role policy"
        code={`
          {
            "Version": "2012-10-17",
            "Statement": [
              {
                "Effect": "Allow",
                "Action": ["s3:GetObject", "s3:PutObject"],
                "Resource": "arn:aws:s3:::invoices-bucket/orders/*"
              },
              {
                "Effect": "Allow",
                "Action": "secretsmanager:GetSecretValue",
                "Resource": "arn:aws:secretsmanager:ap-southeast-1:123456789012:secret:orders-api/*"
              }
            ]
          }
        `}
      />
    </>
  );
}

function Compute() {
  return (
    <>
      <Analogy>Choosing compute is choosing how to staff the shop: a pop-up stall (Lambda), agency staff (Fargate), or hiring and managing your own team (EC2, EKS).</Analogy>
      <DataTable
        head={['Option', 'You Manage', 'Pay For', 'Good For']}
        rows={[
          ['Lambda', 'Just code', 'Each invocation', 'Spiky or event-driven work, small APIs, cron jobs'],
          ['ECS on Fargate', 'Containers', 'vCPU and memory while running', 'Most NestJS / Nuxt SSR apps'],
          ['EC2', 'Servers, OS, patching', 'Instances while running', 'Special hardware, full control'],
          ['EKS', 'Kubernetes workloads', 'Cluster + nodes', 'Many services, teams already on Kubernetes'],
        ]}
      />
      <Callout title="Region">
        <p>
          For Singapore users, <code>ap-southeast-1</code> (Singapore). Government workloads run in GCC landing zones;
          see the SGTS & GCC topic.
        </p>
      </Callout>
    </>
  );
}

function FromCi() {
  return (
    <>
      <Analogy>OIDC from CI is a visitor pass printed at the door for each visit, instead of a permanent key copied into every pipeline.</Analogy>
      <CodeBlock
        label="YAML · GitHub Actions deploying to AWS without stored keys"
        code={`
          permissions:
            id-token: write        # lets the job request an OIDC token
            contents: read

          jobs:
            deploy:
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v7
                - uses: aws-actions/configure-aws-credentials@v5
                  with:
                    role-to-assume: arn:aws:iam::123456789012:role/github-deploy
                    aws-region: ap-southeast-1
                - run: aws ecs update-service --cluster prod --service orders-api --force-new-deployment
        `}
      />
      <p className="muted">
        The role’s trust policy only accepts tokens from your repository (and branch), so a leaked workflow file is
        useless elsewhere.
      </p>
    </>
  );
}

function Cost() {
  return (
    <DataTable
      head={['Watch Out For', 'Why', 'Do This']}
      rows={[
        ['NAT Gateway data', 'Charged per GB, adds up quietly', 'VPC endpoints for S3, ECR and Secrets Manager'],
        ['Idle environments', 'Dev and staging run 24/7', 'Scale to zero at night; schedule tasks'],
        ['Over-sized databases', 'RDS is often the biggest bill', 'Right-size from CloudWatch metrics; use reserved instances'],
        ['Logs kept forever', 'CloudWatch storage grows', 'Set retention (e.g. 30 days) on every log group'],
        ['Surprises', 'Nobody’s watching the bill', 'AWS Budgets with email alerts on day one'],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Public S3 buckets', severity: 'Critical', like: 'Leaving the storage lockers open to the street.', fix: 'Block Public Access on; serve files through CloudFront.' },
  { name: 'Long-lived access keys', severity: 'Critical', like: 'Copying a master key for every contractor, forever.', fix: 'Use roles: OIDC for CI, task roles for ECS, SSO for people.' },
  { name: 'Using the root account', severity: 'Critical', like: 'Running the mall with the owner’s key every day.', fix: 'MFA on root, lock it away; use IAM Identity Center.' },
  { name: 'Database in a public subnet', severity: 'High', like: 'Warehouse doors facing the car park.', fix: 'Private subnets; only the API’s security group may connect.' },
  { name: 'Wildcard policies', severity: 'High', like: 'Badges that open every door “just in case”.', fix: 'Specific actions and resources; review with IAM Access Analyzer.' },
  { name: 'Single availability zone', severity: 'Medium', like: 'One entrance: block it and the mall closes.', fix: 'Spread tasks and Multi-AZ RDS across at least two zones.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html" target="_blank" rel="noreferrer">IAM Policy Evaluation Logic</a>, 'The full decision flow, including cross-account'],
        [<a href="https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html" target="_blank" rel="noreferrer">Well-Architected Framework</a>, 'AWS’s checklist for reliable, secure, affordable systems'],
        [<a href="https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/configuring-openid-connect-in-amazon-web-services" target="_blank" rel="noreferrer">GitHub OIDC with AWS</a>, 'Keyless deploys from Actions'],
        [<a href="https://aws.amazon.com/architecture/" target="_blank" rel="noreferrer">AWS Architecture Center</a>, 'Reference architectures'],
      ]}
    />
  );
}

const aws: Topic = {
  id: 'aws',
  title: 'AWS for Full-Stack Apps',
  shortTitle: 'AWS',
  badge: { text: 'AWS', color: '#ff9900' },
  group: 'Infra & DevOps',
  summary: 'A typical Nuxt + NestJS + Postgres architecture on AWS, IAM, compute choices and keyless CI deploys.',
  updated: 'December 2026',
  sections: [
    { id: 'mall', title: 'The Shopping Mall', summary: 'Tap through a typical architecture.', keywords: 'aws architecture vpc subnet cloudfront s3 alb ecs fargate rds elasticache route 53 waf nat', Content: Mall },
    { id: 'iam', title: 'IAM: Who May Open Which Door', summary: 'Toggle policies and watch the decision.', keywords: 'iam policy evaluation explicit deny implicit deny scp permissions boundary resource policy least privilege role', Content: Iam },
    { id: 'compute', title: 'Choosing Compute', summary: 'Lambda, Fargate, EC2 or EKS.', keywords: 'compute lambda fargate ecs ec2 eks serverless containers region singapore', Content: Compute },
    { id: 'ci', title: 'Deploying From CI', summary: 'GitHub Actions with OIDC, no stored keys.', keywords: 'github actions oidc deploy configure-aws-credentials role trust policy ci cd', Content: FromCi },
    { id: 'cost', title: 'Keeping the Bill Down', summary: 'Where money quietly goes.', keywords: 'cost nat gateway budgets logs retention rds sizing', Content: Cost },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six classic AWS mistakes.', keywords: 'mistakes public s3 access keys root wildcard single az', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official guides.', keywords: 'links iam docs well-architected oidc architecture center', Content: Reading },
  ],
};

export default aws;
