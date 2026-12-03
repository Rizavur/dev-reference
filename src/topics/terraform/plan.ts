/**
 * What `terraform plan` does for a handful of common changes. Each scenario lists the plan lines
 * (with Terraform's own symbols) and the summary counts.
 */

export type Action = 'create' | 'update' | 'replace' | 'destroy' | 'none';

export interface PlanLine {
  action: Action;
  address: string;
  detail: string;
}

export interface Scenario {
  id: string;
  label: string;
  /** The change you made (or that happened). */
  change: string;
  lines: readonly PlanLine[];
  lesson: string;
}

export const SYMBOL: Record<Action, string> = {
  create: '+',
  update: '~',
  replace: '-/+',
  destroy: '-',
  none: ' ',
};

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'add',
    label: 'Add a Bucket',
    change: 'resource "aws_s3_bucket" "uploads" { bucket = "acme-uploads" }',
    lines: [{ action: 'create', address: 'aws_s3_bucket.uploads', detail: 'will be created' }],
    lesson: 'New code, nothing in state yet: Terraform creates it.',
  },
  {
    id: 'resize',
    label: 'Change Instance Size',
    change: 'instance_type = "t3.small"  →  "t3.medium"',
    lines: [{ action: 'update', address: 'aws_instance.api', detail: 'will be updated in-place (instance_type)' }],
    lesson: 'Some attributes can change on the existing resource: an in-place update.',
  },
  {
    id: 'ami',
    label: 'Change the AMI',
    change: 'ami = "ami-0aaa…"  →  "ami-0bbb…"',
    lines: [{ action: 'replace', address: 'aws_instance.api', detail: 'must be replaced (ami forces replacement)' }],
    lesson: 'Some attributes can’t change in place, so the resource is destroyed and recreated. Read plans for -/+ before applying.',
  },
  {
    id: 'rename',
    label: 'Rename in Code',
    change: 'resource "aws_db_instance" "db"  →  "main"',
    lines: [
      { action: 'destroy', address: 'aws_db_instance.db', detail: 'will be destroyed' },
      { action: 'create', address: 'aws_db_instance.main', detail: 'will be created' },
    ],
    lesson: 'Terraform tracks resources by address, so a rename looks like delete + create. Add a moved { from = aws_db_instance.db, to = aws_db_instance.main } block and the plan becomes “no changes”.',
  },
  {
    id: 'drift',
    label: 'Someone Clicked in the Console',
    change: 'A colleague opened port 22 on the security group by hand',
    lines: [{ action: 'update', address: 'aws_security_group.api', detail: 'will be updated in-place (remove ingress 22)' }],
    lesson: 'Drift: reality no longer matches the code. Plan proposes putting it back. Make changes in code, not the console.',
  },
  {
    id: 'remove',
    label: 'Delete From Code',
    change: 'Removed the aws_sqs_queue.jobs block',
    lines: [{ action: 'destroy', address: 'aws_sqs_queue.jobs', detail: 'will be destroyed' }],
    lesson: 'Code is the source of truth: removing it destroys the real thing. Use prevent_destroy on precious resources, or a removed {} block to stop managing it without deleting.',
  },
];

export function summary(lines: readonly PlanLine[]): { add: number; change: number; destroy: number } {
  let add = 0;
  let change = 0;
  let destroy = 0;
  for (const line of lines) {
    if (line.action === 'create') add += 1;
    if (line.action === 'update') change += 1;
    if (line.action === 'destroy') destroy += 1;
    if (line.action === 'replace') {
      add += 1;
      destroy += 1;
    }
  }
  return { add, change, destroy };
}
