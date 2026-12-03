/** Topic: OpenAPI. The spec, contract-first vs code-first, typed clients and versioning. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { BreakingChecker } from './BreakingChecker';

function Menu() {
  return (
    <>
      <Analogy>
        An OpenAPI document is a restaurant menu precise enough to order from blind: every dish (endpoint), its
        ingredients (parameters and body), and exactly what arrives on the plate (responses). Tools read the menu to
        build typed clients, docs, mocks and tests.
      </Analogy>
      <CodeBlock
        label="YAML · openapi.yaml (trimmed)"
        code={`
          openapi: 3.1.0                    # 3.2 (Sept 2025) is backward-compatible; check tool support
          info: { title: Orders API, version: 1.4.0 }
          servers: [{ url: https://api.example.com/v1 }]
          paths:
            /orders/{id}:
              get:
                operationId: getOrder       # becomes the function name in generated clients
                tags: [orders]
                parameters:
                  - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
                responses:
                  '200':
                    description: The order
                    content:
                      application/json:
                        schema: { $ref: '#/components/schemas/Order' }
                  '404': { $ref: '#/components/responses/NotFound' }
                security: [{ bearerAuth: [] }]
          components:
            schemas:
              Order:
                type: object
                required: [id, status, total]
                properties:
                  id: { type: string, format: uuid }
                  status: { type: string, enum: [pending, paid, shipped] }
                  total: { type: number, minimum: 0 }
            securitySchemes:
              bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
        `}
      />
    </>
  );
}

function Approaches() {
  return (
    <>
      <Analogy>Contract-first writes the menu, then cooks. Code-first cooks, then prints the menu from what the kitchen made.</Analogy>
      <DataTable
        head={['', 'Contract-First', 'Code-First']}
        rows={[
          ['Source of truth', 'The YAML file', 'Your code and decorators'],
          ['Frontend can start', 'Immediately, against a mock', 'Once the backend exists'],
          ['Drift risk', 'Code may not match the spec: test it', 'Spec always matches code'],
          ['Typical tools', 'Redocly, Spectral, Prism mock server', '@nestjs/swagger, FastAPI, tsoa'],
          ['Good for', 'Public or multi-team APIs', 'One team owning both ends'],
        ]}
      />
      <CodeBlock
        label="TypeScript · code-first with NestJS (@nestjs/swagger)"
        code={`
          // main.ts
          const config = new DocumentBuilder().setTitle('Orders API').setVersion('1.4.0').addBearerAuth().build();
          const document = SwaggerModule.createDocument(app, config);
          SwaggerModule.setup('docs', app, document);          // UI at /docs, JSON at /docs-json

          // In a controller
          @ApiOkResponse({ type: OrderDto })
          @ApiNotFoundResponse()
          @Get(':id')
          getOrder(@Param('id', ParseUUIDPipe) id: string) { … }
        `}
      />
      <Callout title="Fewer Decorators">
        <p>
          Enable the @nestjs/swagger CLI plugin in <code>nest-cli.json</code> and it infers most properties and
          responses from your DTO types.
        </p>
      </Callout>
    </>
  );
}

function Clients() {
  return (
    <>
      <Analogy>A generated client is a waiter who memorised the menu: misspell a dish and they stop you before you reach the kitchen.</Analogy>
      <CodeBlock
        label="Terminal · generate types from the spec"
        code={`
          npx openapi-typescript https://api.example.com/docs-json -o app/types/api.d.ts
        `}
      />
      <CodeBlock
        label="TypeScript · a fully typed client (openapi-fetch)"
        code={`
          import createClient from 'openapi-fetch';
          import type { paths } from '~/types/api';

          const api = createClient<paths>({ baseUrl: 'https://api.example.com/v1' });

          const { data, error } = await api.GET('/orders/{id}', {
            params: { path: { id: orderId } },        // typo in the path or param = compile error
          });
          // data is typed as Order; error as the 404 body
        `}
      />
      <DataTable
        head={['Tool', 'Generates', 'Notes']}
        rows={[
          ['openapi-typescript + openapi-fetch', 'Types + a tiny typed fetch wrapper', 'No runtime codegen; very light'],
          ['Orval', 'Clients, TanStack Query hooks, mocks', 'Great with Vue Query / React Query'],
          ['Hey API (@hey-api/openapi-ts)', 'SDK, types, Zod schemas, TanStack plugins', 'Plugin-based'],
          ['OpenAPI Generator', 'Clients and servers in 50+ languages', 'Heavier; good for non-TS consumers'],
        ]}
      />
    </>
  );
}

function Versioning() {
  return (
    <>
      <Analogy>Changing a menu: adding a dish is fine; renaming one means regulars order something that no longer exists.</Analogy>
      <BreakingChecker />
      <CodeBlock
        label="YAML · catch breaking changes in CI (oasdiff)"
        code={`
          - name: Check for breaking API changes
            run: |
              git show origin/main:openapi.yaml > base.yaml
              docker run --rm -v "$PWD:/w" tufin/oasdiff breaking /w/base.yaml /w/openapi.yaml --fail-on ERR
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Spec and code drift apart', severity: 'High', like: 'A menu listing dishes the kitchen stopped making.', fix: 'Generate the spec from code, or contract-test the API against it in CI.' },
  { name: 'Breaking changes in a minor release', severity: 'High', like: 'Renaming a dish without telling the regulars.', fix: 'Run oasdiff in CI; version or deprecate instead.' },
  { name: 'Missing operationId', severity: 'Medium', like: 'Dishes with no names, so the waiter invents them.', fix: 'Give every operation a stable, unique operationId.' },
  { name: 'Untyped error responses', severity: 'Medium', like: 'A menu that only describes the meals that go right.', fix: 'Document 4xx/5xx bodies (Problem Details works well).' },
  { name: 'Hand-written client types', severity: 'Medium', like: 'Copying the menu out by hand every week.', fix: 'Generate them from the spec in your build.' },
  { name: 'Huge inline schemas', severity: 'Medium', like: 'Repeating the recipe under every dish.', fix: 'Use components/schemas and $ref.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://learn.openapis.org/" target="_blank" rel="noreferrer">Learn OpenAPI</a>, 'The official beginner-to-advanced guide'],
        [<a href="https://spec.openapis.org/oas/latest.html" target="_blank" rel="noreferrer">OpenAPI Specification</a>, 'The full spec (3.2)'],
        [<a href="https://openapi-ts.dev/" target="_blank" rel="noreferrer">openapi-typescript</a>, 'Types and openapi-fetch'],
        [<a href="https://docs.nestjs.com/openapi/introduction" target="_blank" rel="noreferrer">NestJS OpenAPI</a>, 'Code-first with @nestjs/swagger'],
        [<a href="https://www.oasdiff.com/" target="_blank" rel="noreferrer">oasdiff</a>, 'Breaking-change detection'],
      ]}
    />
  );
}

const openapi: Topic = {
  id: 'openapi',
  title: 'OpenAPI',
  badge: { text: 'API', color: '#6ba539' },
  group: 'Backend',
  summary: 'Describing APIs precisely, generating typed clients, and changing APIs without breaking them.',
  updated: 'December 2026',
  sections: [
    { id: 'menu', title: 'The Precise Menu', summary: 'What an OpenAPI document contains.', keywords: 'openapi swagger spec yaml paths components schemas operationid security 3.1 3.2', Content: Menu },
    { id: 'approaches', title: 'Contract-First vs Code-First', summary: 'Which comes first, the spec or the code.', keywords: 'contract first code first design first nestjs swagger decorators documentbuilder', Content: Approaches },
    { id: 'clients', title: 'Typed Clients', summary: 'Generate types and clients from the spec.', keywords: 'codegen openapi-typescript openapi-fetch orval hey-api openapi generator typed client', Content: Clients },
    { id: 'versioning', title: 'Breaking Changes', summary: 'Tick your planned changes and see which break clients.', keywords: 'breaking change versioning semver deprecation oasdiff compatibility', Content: Versioning },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common OpenAPI mistakes.', keywords: 'mistakes drift operationid errors', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Guides, the spec and tools.', keywords: 'links learn openapi spec oasdiff', Content: Reading },
  ],
};

export default openapi;
