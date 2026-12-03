/** Topic: Terraform (1.17) and OpenTofu. State, plan/apply, modules, backends and workflow. */
import { Analogy, Callout, CodeBlock, DataTable, FlowStepper, MistakeGrid, type FlowStep, type Lane, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { PlanSimulator } from './PlanSimulator';

const LANES: readonly Lane[] = [
  { id: 'code', label: 'Your .tf Code' },
  { id: 'state', label: 'State File' },
  { id: 'cloud', label: 'AWS' },
];

const LOOP: readonly FlowStep[] = [
  { from: 'code', to: 'code', label: 'terraform init', title: 'Init', text: 'Downloads providers and modules, and connects to the remote state backend.' },
  { from: 'state', to: 'cloud', label: 'refresh: read real resources', title: 'Check Reality', text: 'Plan first asks AWS what actually exists for every resource in state.', colour: 'purple' },
  { from: 'code', to: 'state', label: 'diff: desired vs recorded vs real', title: 'Compare', text: 'It compares three things: what the code wants, what state remembers, and what AWS really has.', colour: 'purple' },
  { from: 'state', to: 'code', label: 'Plan: 1 to add, 1 to change, 0 to destroy', title: 'Show the Plan', text: 'Nothing has changed yet. This is the moment to read carefully, especially any -/+ (replace) or - (destroy).', colour: 'orange' },
  { from: 'code', to: 'cloud', label: 'terraform apply (the saved plan)', title: 'Apply', text: 'Terraform makes the API calls, in dependency order, in parallel where it can.', colour: 'green' },
  { from: 'cloud', to: 'state', label: 'record IDs and attributes', title: 'Remember', text: 'State now maps every resource address in your code to a real ID in AWS.', colour: 'green' },
];

function Blueprint() {
  return (
    <>
      <Analogy>
        Your .tf files are the architect’s blueprint. The state file is the site manager’s ledger of what was actually
        built and where. Plan is the walk-through comparing blueprint, ledger and building; apply is the builders doing
        only the differences.
      </Analogy>
      <FlowStepper lanes={LANES} steps={LOOP} />
    </>
  );
}

function Plans() {
  return (
    <>
      <Analogy>Reading a plan is reading a quote before renovation: + is new work, ~ is adjusting, -/+ is knocking down and rebuilding.</Analogy>
      <PlanSimulator />
    </>
  );
}

function StateAndBackends() {
  return (
    <>
      <Analogy>The ledger must live in the site office (a shared backend), not in one builder’s pocket, with a sign-out sheet so two crews don’t build at once (locking).</Analogy>
      <CodeBlock
        label="HCL · backend.tf: S3 with native locking"
        code={`
          terraform {
            required_version = ">= 1.10"
            required_providers {
              aws = { source = "hashicorp/aws", version = "~> 6.0" }
            }

            backend "s3" {
              bucket       = "acme-terraform-state"
              key          = "prod/network/terraform.tfstate"
              region       = "ap-southeast-1"
              encrypt      = true
              use_lockfile = true      # S3-native locking; no DynamoDB table needed
            }
          }
        `}
      />
      <DataTable
        head={['State Command', 'Use It To']}
        rows={[
          [<code>terraform state list</code>, 'See every resource Terraform manages here'],
          [<code>terraform state show aws_instance.api</code>, 'See what’s recorded for one resource'],
          [<code>{'import { to = … id = "…" }'}</code>, 'Adopt something created by hand (import block, then plan)'],
          [<code>{'moved { from = … to = … }'}</code>, 'Rename or move into a module without recreating'],
          [<code>{'removed { from = … }'}</code>, 'Stop managing a resource without destroying it'],
        ]}
      />
      <Callout tone="warn" title="State Holds Secrets">
        <p>State contains every attribute, including generated passwords. Encrypt the bucket, restrict access, and never commit .tfstate files.</p>
      </Callout>
    </>
  );
}

function Modules() {
  return (
    <>
      <Analogy>A module is a prefab room design: describe it once, place it in many buildings with different paint (variables).</Analogy>
      <CodeBlock
        label="HCL · modules/service/variables.tf, main.tf, outputs.tf"
        code={`
          variable "name"          { type = string }
          variable "desired_count" {
            type    = number
            default = 2
            validation {
              condition     = var.desired_count >= 1
              error_message = "Run at least one task."
            }
          }

          resource "aws_ecs_service" "this" {
            name            = var.name
            desired_count   = var.desired_count
            # …
          }

          output "service_name" { value = aws_ecs_service.this.name }
        `}
      />
      <CodeBlock
        label="HCL · using it"
        code={`
          module "orders_api" {
            source        = "../modules/service"           # or a registry / git source with ?ref=v1.2.0
            name          = "orders-api"
            desired_count = 3
          }

          # Many copies from a map
          module "workers" {
            source   = "../modules/service"
            for_each = { emails = 1, reports = 2 }
            name          = each.key
            desired_count = each.value
          }
        `}
      />
    </>
  );
}

function Workflow() {
  return (
    <>
      <DataTable
        head={['Command', 'Does']}
        rows={[
          [<code>terraform fmt -recursive</code>, 'Formats every file'],
          [<code>terraform validate</code>, 'Checks syntax and references'],
          [<code>terraform plan -out=tfplan</code>, 'Saves the exact plan to apply'],
          [<code>terraform apply tfplan</code>, 'Applies exactly what was reviewed'],
          [<code>terraform plan -refresh-only</code>, 'Shows drift without changing anything'],
          [<code>terraform output -json</code>, 'Outputs for scripts and other tools'],
          [<code>terraform test</code>, 'Runs .tftest.hcl tests against modules'],
        ]}
      />
      <CodeBlock
        label="YAML · plan on pull requests, apply on merge (GitHub Actions)"
        code={`
          - uses: hashicorp/setup-terraform@v3
          - run: terraform init -input=false
          - run: terraform fmt -check -recursive
          - run: terraform plan -input=false -out=tfplan
          # On main only, after review:
          - run: terraform apply -input=false tfplan
        `}
      />
      <Callout title="Terraform or OpenTofu?">
        <p>
          OpenTofu is the open-source (MPL) fork of Terraform, a near drop-in replacement with <code>tofu</code> instead
          of <code>terraform</code>. Terragrunt works with both. Pick one per organisation and pin its version.
        </p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Local state files', severity: 'Critical', like: 'The only copy of the building ledger in one builder’s pocket.', fix: 'Remote backend with encryption and locking from day one.' },
  { name: 'Applying without reading the plan', severity: 'Critical', like: 'Signing a renovation quote that says “demolish kitchen”.', fix: 'Review every -/+ and -; save the plan and apply that file.' },
  { name: 'Clicking in the console', severity: 'High', like: 'Rebuilding a wall the ledger doesn’t know about.', fix: 'Change code, not the console; detect drift with scheduled plans.' },
  { name: 'One giant state for everything', severity: 'High', like: 'One ledger for every building in the city: slow, and one mistake hits all.', fix: 'Split state by environment and component (network, data, apps).' },
  { name: 'Unpinned providers and modules', severity: 'Medium', like: 'Prefab parts that change shape on every delivery.', fix: 'Commit .terraform.lock.hcl; pin module ?ref= tags and provider ~> versions.' },
  { name: 'Secrets in .tf or tfvars', severity: 'High', like: 'Writing the safe combination on the blueprint.', fix: 'Read from Secrets Manager / SSM, or generate with ephemeral resources.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://developer.hashicorp.com/terraform/docs" target="_blank" rel="noreferrer">Terraform Docs</a>, 'Language, CLI and backends'],
        [<a href="https://registry.terraform.io/providers/hashicorp/aws/latest/docs" target="_blank" rel="noreferrer">AWS Provider</a>, 'Every AWS resource and its arguments'],
        [<a href="https://opentofu.org/docs/" target="_blank" rel="noreferrer">OpenTofu Docs</a>, 'The open-source fork'],
        [<a href="https://developer.hashicorp.com/terraform/language/modules/develop" target="_blank" rel="noreferrer">Module Development</a>, 'Writing good modules'],
      ]}
    />
  );
}

const terraform: Topic = {
  id: 'terraform',
  title: 'Terraform',
  badge: { text: 'TF', color: '#7b42bc' },
  group: 'Infra & DevOps',
  summary: 'Infrastructure as code: state, plans, modules and a safe workflow, for Terraform 1.17 and OpenTofu.',
  updated: 'December 2026',
  sections: [
    { id: 'blueprint', title: 'Blueprint, Ledger, Building', summary: 'The init → plan → apply loop, animated.', keywords: 'terraform what is iac infrastructure as code init plan apply state loop', Content: Blueprint },
    { id: 'plans', title: 'Reading a Plan', summary: 'Pick a change, read the plan.', keywords: 'plan output create update replace destroy symbols drift rename moved forces replacement', Content: Plans },
    { id: 'state', title: 'State and Backends', summary: 'Remote state, locking and state commands.', keywords: 'state backend s3 lock use_lockfile dynamodb import moved removed tfstate', Content: StateAndBackends },
    { id: 'modules', title: 'Modules', summary: 'Reusable building blocks with variables and outputs.', keywords: 'module variables outputs validation for_each source registry', Content: Modules },
    { id: 'workflow', title: 'Workflow and CI', summary: 'Commands, and plan-on-PR / apply-on-merge.', keywords: 'fmt validate plan out apply refresh-only test ci github actions opentofu', Content: Workflow },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways Terraform bites.', keywords: 'mistakes local state console drift giant state pin secrets', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs and the AWS provider.', keywords: 'links terraform docs aws provider opentofu', Content: Reading },
  ],
};

export default terraform;
