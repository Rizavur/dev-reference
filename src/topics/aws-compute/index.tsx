/** Topic: AWS compute: EC2, ECS (Fargate and EC2) and EKS. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { EcsServiceDemo } from './EcsServiceDemo';

function Housing() {
  return (
    <>
      <Analogy>
        EC2 is renting an empty flat: you furnish it, fix the boiler and change the locks. ECS on Fargate is a hotel:
        bring your luggage (containers) and they handle the building. EKS is running a hotel chain with Kubernetes as
        the general manager: powerful, but you’re now in the hotel business.
      </Analogy>
      <DataTable
        head={['', 'EC2', 'ECS on Fargate', 'ECS on EC2', 'EKS']}
        rows={[
          ['You manage', 'OS, patching, scaling, everything', 'Task definitions', 'Tasks + the EC2 fleet', 'Kubernetes objects (+ nodes, unless Auto Mode)'],
          ['Unit of work', 'Instance', 'Task (one or more containers)', 'Task', 'Pod'],
          ['Learning curve', 'Low to start', 'Low', 'Medium', 'High'],
          ['Good for', 'Special hardware, legacy apps, full control', 'Most web APIs and workers', 'Cheaper at steady scale, GPUs', 'Many services, multi-cloud, Kubernetes skills in the team'],
        ]}
      />
    </>
  );
}

function Ecs() {
  return (
    <>
      <Analogy>
        A task definition is a recipe card. A task is one plate cooked from it. A service is the head chef promising
        “there will always be three plates on the pass”, replacing any that get dropped. The cluster is the kitchen.
      </Analogy>
      <EcsServiceDemo />
      <CodeBlock
        label="JSON · a Fargate task definition (trimmed)"
        code={`
          {
            "family": "orders-api",
            "requiresCompatibilities": ["FARGATE"],
            "networkMode": "awsvpc",
            "cpu": "512",
            "memory": "1024",
            "executionRoleArn": "arn:aws:iam::123456789012:role/ecsTaskExecution",  // pull image, read secrets
            "taskRoleArn": "arn:aws:iam::123456789012:role/orders-api",             // what the app itself may do
            "containerDefinitions": [{
              "name": "api",
              "image": "123456789012.dkr.ecr.ap-southeast-1.amazonaws.com/orders-api:1.4.0",
              "portMappings": [{ "containerPort": 3000 }],
              "secrets": [{ "name": "DATABASE_URL", "valueFrom": "arn:aws:secretsmanager:…:orders-db-url" }],
              "logConfiguration": { "logDriver": "awslogs", "options": { "awslogs-group": "/ecs/orders-api", "awslogs-region": "ap-southeast-1", "awslogs-stream-prefix": "api" } },
              "healthCheck": { "command": ["CMD-SHELL", "wget -qO- localhost:3000/health || exit 1"] }
            }]
          }
        `}
      />
      <DataTable
        head={['Setting', 'Means']}
        rows={[
          ['minimumHealthyPercent / maximumPercent', 'How many tasks may be down / extra during a deployment (100 / 200 = start new before stopping old)'],
          ['Deployment circuit breaker', 'Rolls back automatically if new tasks keep failing'],
          ['Service auto scaling', 'Change the desired count on CPU, memory or requests per target'],
          ['Execution role vs task role', 'ECS’s permissions (pull, logs, secrets) vs your app’s permissions (S3, SQS…)'],
        ]}
      />
    </>
  );
}

function Ec2() {
  return (
    <>
      <Analogy>Instance families are car types: t is a city hatchback (bursty), m the family sedan (balanced), c the sports car (CPU), r the removal van (memory), g the specialist rig (GPU).</Analogy>
      <DataTable
        head={['Family', 'Optimised For', 'Example']}
        rows={[
          ['t (t4g, t3)', 'Burstable, cheap, low steady load', 'Dev boxes, small sites'],
          ['m (m7g, m7i)', 'Balanced CPU and memory', 'General app servers'],
          ['c (c7g, c7i)', 'Compute', 'CPU-heavy APIs, batch jobs'],
          ['r (r7g)', 'Memory', 'Caches, in-memory analytics'],
          ['g / p', 'GPUs', 'ML inference and training'],
        ]}
      />
      <DataTable
        head={['Pricing', 'Pay', 'Use For']}
        rows={[
          ['On-Demand', 'Full price, no commitment', 'Spiky or short-lived'],
          ['Savings Plans', 'Up to ~70% less for a 1- or 3-year commitment', 'Your steady baseline (also covers Fargate and Lambda)'],
          ['Spot', 'Up to ~90% less; can be reclaimed with 2 minutes’ notice', 'Fault-tolerant batch jobs, CI runners'],
        ]}
      />
      <Callout title="No SSH Keys">
        <p>
          Use Systems Manager Session Manager (<code>aws ssm start-session --target i-…</code>) instead of opening port 22.
          Graviton (the “g” in m7g) is usually 20%+ cheaper for the same work.
        </p>
      </Callout>
    </>
  );
}

function Eks() {
  return (
    <>
      <Analogy>AWS runs the hotel chain’s head office (the control plane); you decide which hotels and staff exist (nodes and pods), unless you let Auto Mode staff them for you.</Analogy>
      <DataTable
        head={['Kubernetes Object', 'Like', 'ECS Equivalent']}
        rows={[
          ['Pod', 'One plate (one or more containers)', 'Task'],
          ['Deployment', 'The head chef keeping N plates out', 'Service'],
          ['Service (Kubernetes)', 'A stable counter number for a dish', 'Service discovery / target group'],
          ['Ingress', 'The host at the door routing guests', 'ALB listener rules'],
          ['ConfigMap / Secret', 'Notes and the safe', 'Environment / secrets'],
          ['Node', 'A kitchen', 'Container instance'],
        ]}
      />
      <CodeBlock
        label="Terminal · first steps with a cluster"
        code={`
          aws eks update-kubeconfig --name prod --region ap-southeast-1
          kubectl get nodes
          kubectl get pods -n orders
          kubectl logs deploy/orders-api -n orders --tail=100
          kubectl rollout status deploy/orders-api -n orders
          kubectl rollout undo deploy/orders-api -n orders
        `}
      />
      <p className="muted">
        Node options: managed node groups (you choose instance types), Karpenter (scales nodes to fit pending pods), or
        EKS Auto Mode (AWS manages nodes, networking and storage add-ons for you).
      </p>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'One task / one instance only', severity: 'High', like: 'A restaurant with one chef and no backup.', fix: 'At least two tasks or instances across two availability zones.' },
  { name: 'Mixing up task and execution roles', severity: 'High', like: 'Giving the delivery driver the chef’s keys, or the reverse.', fix: 'Execution role: pull, logs, secrets. Task role: the app’s own AWS access.' },
  { name: 'No health checks', severity: 'High', like: 'Never checking whether the chef has actually turned up.', fix: 'Container and target-group health checks on a real /health route.' },
  { name: 'Choosing EKS too early', severity: 'Medium', like: 'Buying a hotel chain to host one guest.', fix: 'Start with ECS on Fargate; move when you need what Kubernetes offers.' },
  { name: 'SSH on port 22 from anywhere', severity: 'Critical', like: 'A back door propped open onto the street.', fix: 'Session Manager, no inbound SSH.' },
  { name: 'Ignoring Graviton and Savings Plans', severity: 'Medium', like: 'Paying list price for every night, forever.', fix: 'ARM images (multi-arch builds) and a Savings Plan for the baseline.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html" target="_blank" rel="noreferrer">ECS Developer Guide</a>, 'Task definitions, services and deployments'],
        [<a href="https://docs.aws.amazon.com/AmazonECS/latest/bestpracticesguide/intro.html" target="_blank" rel="noreferrer">ECS Best Practices</a>, 'Networking, scaling and security'],
        [<a href="https://docs.aws.amazon.com/eks/latest/best-practices/introduction.html" target="_blank" rel="noreferrer">EKS Best Practices</a>, 'The official EKS guide'],
        [<a href="https://aws.amazon.com/ec2/instance-types/" target="_blank" rel="noreferrer">EC2 Instance Types</a>, 'Every family and size'],
      ]}
    />
  );
}

const awsCompute: Topic = {
  id: 'aws-compute',
  title: 'EC2, ECS & EKS',
  badge: { text: 'EC', color: '#ed7100' },
  group: 'Infra & DevOps',
  summary: 'Running code on AWS: when to pick EC2, ECS (Fargate) or EKS, and how ECS services keep tasks alive.',
  updated: 'December 2026',
  sections: [
    { id: 'housing', title: 'Flat, Hotel or Hotel Chain', summary: 'EC2 vs ECS vs EKS at a glance.', keywords: 'ec2 ecs eks fargate compare choose compute containers kubernetes', Content: Housing },
    { id: 'ecs', title: 'ECS: Tasks and Services', summary: 'Crash a task, deploy a version, watch the service react.', keywords: 'ecs task definition task service cluster rolling deployment desired count execution role task role circuit breaker autoscaling', Content: Ecs },
    { id: 'ec2', title: 'EC2: Instances and Pricing', summary: 'Instance families, pricing models and access.', keywords: 'ec2 instance types t m c r g graviton on-demand savings plans spot session manager ssh', Content: Ec2 },
    { id: 'eks', title: 'EKS: Kubernetes on AWS', summary: 'Kubernetes objects mapped to ECS, and kubectl basics.', keywords: 'eks kubernetes pod deployment service ingress node kubectl karpenter auto mode', Content: Eks },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six compute mistakes.', keywords: 'mistakes single task roles health check eks ssh graviton', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official guides.', keywords: 'links ecs eks ec2 docs best practices', Content: Reading },
  ],
};

export default awsCompute;
