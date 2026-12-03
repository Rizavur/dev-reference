/** Topic: Terragrunt 1.x. Keeping Terraform/OpenTofu DRY across environments; units, stacks, dependencies. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { RunOrder } from './RunOrder';

function MealPlanner() {
  return (
    <>
      <Analogy>
        Terraform modules are recipes. Terragrunt is the meal planner: it cooks the same recipe for dev, staging and
        prod with different portions, keeps one shopping list for the shared bits (backend, provider), and knows the
        sauce must be made before the pasta.
      </Analogy>
      <DataTable
        head={['Without Terragrunt', 'With Terragrunt']}
        rows={[
          ['Backend block copied into every folder', 'Defined once in root.hcl, generated everywhere'],
          ['Provider block copied into every folder', 'Generated from root.hcl'],
          ['Outputs passed between folders by hand', 'dependency blocks read them automatically'],
          ['Run each folder yourself, in the right order', 'run --all works out the order'],
          ['Copy-paste a whole environment for a new one', 'One terragrunt.stack.hcl per environment'],
        ]}
      />
    </>
  );
}

function Layout() {
  return (
    <>
      <Analogy>A unit is one dish; a stack is the full menu for one event.</Analogy>
      <CodeBlock
        label="Folders · a typical live repo"
        code={`
          live/
            root.hcl                     # shared: remote state, provider, common inputs
            staging/
              env.hcl                    # environment values (account, region, sizes)
              vpc/terragrunt.hcl         # a unit
              database/terragrunt.hcl
              orders-api/terragrunt.hcl
            prod/
              env.hcl
              terragrunt.stack.hcl       # or: generate the units from a blueprint
          modules/                       # (or a separate, versioned catalog repo)
            vpc/  database/  ecs-service/
        `}
      />
      <CodeBlock
        label="HCL · live/root.hcl"
        code={`
          locals {
            env = read_terragrunt_config(find_in_parent_folders("env.hcl")).locals
          }

          remote_state {
            backend = "s3"
            generate = { path = "backend.tf", if_exists = "overwrite_terragrunt" }
            config = {
              bucket       = "acme-tfstate-\${local.env.account}"
              key          = "\${path_relative_to_include()}/terraform.tfstate"   # one state per unit
              region       = local.env.region
              encrypt      = true
              use_lockfile = true
            }
          }

          generate "provider" {
            path      = "provider.tf"
            if_exists = "overwrite_terragrunt"
            contents  = <<-EOF
              provider "aws" {
                region = "\${local.env.region}"
                default_tags { tags = { Environment = "\${local.env.name}", ManagedBy = "terragrunt" } }
              }
            EOF
          }
        `}
      />
      <CodeBlock
        label="HCL · live/staging/orders-api/terragrunt.hcl (a unit)"
        code={`
          include "root" { path = find_in_parent_folders("root.hcl") }

          terraform {
            source = "git::git@github.com:acme/infra-modules.git//ecs-service?ref=v2.3.0"
          }

          dependency "database" {
            config_path = "../database"
            mock_outputs = { endpoint = "mock.db.local" }          # lets plan run before the DB exists
            mock_outputs_allowed_terraform_commands = ["validate", "plan"]
          }

          inputs = {
            name          = "orders-api"
            desired_count = 2
            db_endpoint   = dependency.database.outputs.endpoint
          }
        `}
      />
    </>
  );
}

function Stacks() {
  return (
    <>
      <Analogy>An explicit stack is a set menu: list the dishes once, and Terragrunt lays the table (generates the unit folders).</Analogy>
      <CodeBlock
        label="HCL · live/prod/terragrunt.stack.hcl"
        code={`
          unit "vpc" {
            source = "git::git@github.com:acme/infra-catalog.git//units/vpc?ref=v1.4.0"
            path   = "vpc"
            values = { cidr = "10.30.0.0/16" }
          }

          unit "database" {
            source = "git::git@github.com:acme/infra-catalog.git//units/database?ref=v1.4.0"
            path   = "database"
            values = { instance_class = "db.r7g.large", multi_az = true }
          }

          unit "orders_api" {
            source = "git::git@github.com:acme/infra-catalog.git//units/ecs-service?ref=v1.4.0"
            path   = "orders-api"
            values = { desired_count = 4 }
          }
        `}
      />
      <DataTable
        head={['Command', 'Does']}
        rows={[
          [<code>terragrunt stack generate</code>, 'Writes the unit folders from terragrunt.stack.hcl'],
          [<code>terragrunt stack run plan</code>, 'Plans every unit in the stack'],
          [<code>terragrunt stack output</code>, 'All units’ outputs as one object'],
        ]}
      />
    </>
  );
}

function Ordering() {
  return (
    <>
      <RunOrder />
      <DataTable
        head={['Command', 'Does']}
        rows={[
          [<code>terragrunt plan</code>, 'Plan one unit (run in its folder)'],
          [<code>terragrunt run --all plan</code>, 'Plan every unit below this folder, in dependency order'],
          [<code>terragrunt run --all apply</code>, 'Apply everything, dependencies first'],
          [<code>terragrunt dag graph</code>, 'Print the dependency graph'],
          [<code>terragrunt hcl fmt</code>, 'Format all HCL files'],
        ]}
      />
      <Callout tone="warn" title="Use run --all With Care in Prod">
        <p>Plan the whole tree, but prefer applying one unit (or one stack) at a time in production, after review.</p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Unpinned module sources', severity: 'High', like: 'A recipe that changes every time you open the book.', fix: 'Always ?ref=vX.Y.Z on git sources; promote versions dev → prod.' },
  { name: 'One state key for many units', severity: 'Critical', like: 'Two dishes written on the same order slip.', fix: 'Use path_relative_to_include() in the state key.' },
  { name: 'mock_outputs leaking into apply', severity: 'High', like: 'Serving the plastic display food.', fix: 'Restrict mock_outputs_allowed_terraform_commands to validate and plan.' },
  { name: 'Logic in terragrunt.hcl', severity: 'Medium', like: 'Rewriting the recipe in the meal plan.', fix: 'Keep resources in modules; Terragrunt only wires inputs.' },
  { name: 'Both terragrunt.hcl and terragrunt.stack.hcl in one folder', severity: 'Medium', like: 'A dish and a menu in the same pot.', fix: 'A folder is either a unit or a stack (1.0 now errors on this).' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.terragrunt.com/" target="_blank" rel="noreferrer">Terragrunt Docs</a>, 'Units, stacks, includes and every function'],
        [<a href="https://www.gruntwork.io/blog/terragrunt-1-0-released" target="_blank" rel="noreferrer">Terragrunt 1.0 Announcement</a>, 'What 1.0 changed and its compatibility promise'],
        [<a href="https://github.com/gruntwork-io/terragrunt-infrastructure-live-stacks-example" target="_blank" rel="noreferrer">Live Stacks Example</a>, 'A reference repository layout'],
      ]}
    />
  );
}

const terragrunt: Topic = {
  id: 'terragrunt',
  title: 'Terragrunt',
  badge: { text: 'TG', color: '#4f46e5' },
  group: 'Infra & DevOps',
  summary: 'Keeping Terraform and OpenTofu DRY across environments with units, stacks and dependencies (Terragrunt 1.x).',
  updated: 'December 2026',
  sections: [
    { id: 'meal-planner', title: 'The Meal Planner', summary: 'What Terragrunt adds on top of Terraform.', keywords: 'terragrunt what is dry terraform wrapper why', Content: MealPlanner },
    { id: 'layout', title: 'Units and root.hcl', summary: 'Repo layout, shared config and a unit.', keywords: 'unit root.hcl include remote_state generate provider dependency mock_outputs inputs find_in_parent_folders layout', Content: Layout },
    { id: 'stacks', title: 'Stacks', summary: 'Generate an environment from one file.', keywords: 'stack terragrunt.stack.hcl unit values generate output catalog', Content: Stacks },
    { id: 'ordering', title: 'Dependency Order', summary: 'How run --all orders apply and destroy.', keywords: 'run --all apply destroy order dag graph dependencies parallel', Content: Ordering },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Five Terragrunt traps.', keywords: 'mistakes pin ref state key mock outputs', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs and examples.', keywords: 'links terragrunt docs gruntwork example', Content: Reading },
  ],
};

export default terragrunt;
