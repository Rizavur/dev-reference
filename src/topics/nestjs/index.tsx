/** Topic: NestJS (v12). Request lifecycle, modules and DI, validation, recipes. */
import {
  Analogy,
  Callout,
  CheckGates,
  CodeBlock,
  DataTable,
  MistakeGrid,
  type Gate,
  type GateScenario,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';

const LIFECYCLE: readonly Gate[] = [
  { name: 'Middleware', asks: 'Logging, CORS, cookies, raw request tweaks' },
  { name: 'Guards', asks: 'May this caller run this route?' },
  { name: 'Interceptors (before)', asks: 'Start timers, caching, wrap the call' },
  { name: 'Pipes', asks: 'Validate and transform params and body' },
  { name: 'Controller → Service', asks: 'Your route handler and business logic' },
  { name: 'Interceptors (after)', asks: 'Shape or map the response' },
];

type Scenario = 'ok' | 'guard' | 'pipe' | 'service';

const SCENARIOS: Record<Scenario, GateScenario> = {
  ok: { label: 'Success', item: 'POST /orders with a valid token and body', failsAt: null, reason: '201 Created: the interceptor wrapped the result and sent it.' },
  guard: { label: 'No Token', item: 'POST /orders without Authorization', failsAt: 1, reason: 'The guard returned false → exception filter sends 403 Forbidden. The body was never validated, the handler never ran.' },
  pipe: { label: 'Bad Body', item: '{ "quantity": "lots" }', failsAt: 3, reason: 'ValidationPipe threw BadRequestException → exception filter sends 400 with the field errors.' },
  service: { label: 'Not Found', item: 'POST /orders for a product that doesn’t exist', failsAt: 4, reason: 'The service threw NotFoundException → exception filter sends 404. Unknown errors become 500.' },
};

function Lifecycle() {
  return (
    <>
      <Analogy>
        A request is a passenger going through an airport: the entrance doors (middleware), passport control (guards),
        baggage wrapping (interceptors), customs (pipes), then the gate (controller) and the flight crew (services). If
        anything goes wrong anywhere, the help desk (exception filters) turns it into a proper answer.
      </Analogy>
      <CheckGates label="Request to follow" itemLabel="Request" gates={LIFECYCLE} scenarios={SCENARIOS} initial="ok" />
      <DataTable
        head={['Piece', 'Decorator / Interface', 'Use It For']}
        rows={[
          ['Middleware', <code>NestMiddleware</code>, 'Things that don’t need to know which handler runs'],
          ['Guard', <><code>CanActivate</code>, <code> @UseGuards()</code></>, 'Authentication and authorisation (roles, ownership)'],
          ['Interceptor', <><code>NestInterceptor</code>, <code> @UseInterceptors()</code></>, 'Logging, timing, caching, mapping responses, timeouts'],
          ['Pipe', <><code>PipeTransform</code>, <code> @UsePipes()</code></>, 'Validation and type conversion (ParseIntPipe, ValidationPipe)'],
          ['Exception filter', <><code>ExceptionFilter</code>, <code> @Catch()</code></>, 'Turning errors into consistent HTTP responses'],
        ]}
      />
    </>
  );
}

function Modules() {
  return (
    <>
      <Analogy>
        Dependency injection is a kitchen supplier directory. A chef (class) says “I need a milk supplier” in their
        constructor; Nest looks it up in the module’s directory and hands one over. Swap the supplier (a mock in tests)
        without touching the chef.
      </Analogy>
      <CodeBlock
        label="TypeScript · orders.module.ts, orders.service.ts, orders.controller.ts"
        code={`
          @Module({
            imports: [PrismaModule],                 // modules whose exports we use
            controllers: [OrdersController],
            providers: [OrdersService],              // registered in this module's directory
            exports: [OrdersService],                // available to modules that import this one
          })
          export class OrdersModule {}

          @Injectable()
          export class OrdersService {
            constructor(private readonly prisma: PrismaService) {}   // injected

            create(userId: string, dto: CreateOrderDto) {
              return this.prisma.order.create({ data: { userId, ...dto } });
            }
          }

          @Controller('orders')
          @UseGuards(JwtAuthGuard)
          export class OrdersController {
            constructor(private readonly orders: OrdersService) {}

            @Post()
            create(@CurrentUser() user: User, @Body() dto: CreateOrderDto) {
              return this.orders.create(user.id, dto);
            }
          }
        `}
      />
      <DataTable
        head={['Scope', 'One Instance Per…', 'Use When']}
        rows={[
          ['DEFAULT (singleton)', 'App', 'Almost always'],
          ['REQUEST', 'Request', 'You truly need per-request state; it’s slower and spreads to dependants'],
          ['TRANSIENT', 'Injection', 'Each consumer needs its own copy (e.g. a logger with context)'],
        ]}
      />
    </>
  );
}

function Validation() {
  return (
    <>
      <Analogy>DTOs are the customs declaration form: anything not on the form gets stopped at the border.</Analogy>
      <CodeBlock
        label="TypeScript · global validation (main.ts) and a DTO"
        code={`
          app.useGlobalPipes(new ValidationPipe({
            whitelist: true,              // strip properties not in the DTO
            forbidNonWhitelisted: true,   // …or reject them outright
            transform: true,              // turn "5" into 5, plain objects into DTO classes
          }));

          export class CreateOrderDto {
            @IsUUID() productId: string;
            @IsInt() @Min(1) @Max(99) quantity: number;
            @IsOptional() @IsString() @MaxLength(200) note?: string;
          }
        `}
      />
      <Callout title="New in NestJS 12">
        <p>
          Route decorators such as <code>@Body()</code> also accept a <code>schema</code> option taking any Standard
          Schema object (Zod, Valibot, ArkType). class-validator remains the documented default.
        </p>
      </Callout>
    </>
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · a roles guard"
        code={`
          export const Roles = Reflector.createDecorator<string[]>();

          @Injectable()
          export class RolesGuard implements CanActivate {
            constructor(private reflector: Reflector) {}

            canActivate(ctx: ExecutionContext): boolean {
              const required = this.reflector.getAllAndOverride(Roles, [ctx.getHandler(), ctx.getClass()]);
              if (!required) return true;
              const { user } = ctx.switchToHttp().getRequest();
              return required.some((role) => user?.roles?.includes(role));
            }
          }

          // Usage: @Roles(['admin']) on a controller or handler
        `}
      />
      <CodeBlock
        label="TypeScript · a timing interceptor"
        code={`
          @Injectable()
          export class TimingInterceptor implements NestInterceptor {
            private readonly logger = new Logger('HTTP');

            intercept(ctx: ExecutionContext, next: CallHandler) {
              const started = Date.now();
              const { method, url } = ctx.switchToHttp().getRequest();
              return next.handle().pipe(
                tap(() => this.logger.log(\`\${method} \${url} \${Date.now() - started}ms\`)),
              );
            }
          }
        `}
      />
      <CodeBlock
        label="TypeScript · testing a service with a fake dependency"
        code={`
          const module = await Test.createTestingModule({
            providers: [
              OrdersService,
              { provide: PrismaService, useValue: { order: { create: vi.fn().mockResolvedValue({ id: 'o1' }) } } },
            ],
          }).compile();

          const service = module.get(OrdersService);
          await expect(service.create('u1', { productId: 'p1', quantity: 1 })).resolves.toEqual({ id: 'o1' });
        `}
      />
    </>
  );
}

function Version() {
  return (
    <DataTable
      head={['NestJS 12 (August 2026)', 'What It Means for You']}
      rows={[
        ['Core packages are ESM', 'CommonJS apps keep working; nest new asks CJS or ESM'],
        ['Node.js 20.19+ or 22.12+', 'Upgrade Node before nest upgrade'],
        ['TypeScript 6', 'nest upgrade bumps it for you'],
        ['Standard Schema validation', 'Use Zod or Valibot schemas directly on route params'],
        ['@nestjs/observe', 'Official tracing that understands controllers and providers'],
        ['Upgrade path', <code>npm i -g @nestjs/cli@latest && nest upgrade</code>],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'ValidationPipe without whitelist', severity: 'Critical', like: 'Customs that reads the form but lets anything else through: { "role": "admin" } sneaks in.', fix: 'whitelist: true (and forbidNonWhitelisted).' },
  { name: 'Business logic in controllers', severity: 'High', like: 'The gate agent flying the plane.', fix: 'Controllers translate HTTP; services do the work.' },
  { name: 'Circular dependencies', severity: 'High', like: 'Two suppliers who each need the other before they can start.', fix: 'Extract the shared part into a third provider; forwardRef is a last resort.' },
  { name: 'REQUEST scope by default', severity: 'Medium', like: 'Hiring a new chef for every order.', fix: 'Keep singletons; pass request data as arguments or use AsyncLocalStorage (nestjs-cls).' },
  { name: 'CPU-heavy work on the request thread', severity: 'Medium', like: 'The only check-in desk stops to count every coin.', fix: 'Move it to a queue worker (BullMQ) or worker threads.' },
  { name: 'No graceful shutdown', severity: 'Medium', like: 'Closing the airport with planes still boarding.', fix: 'app.enableShutdownHooks() and close DB connections in onModuleDestroy.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.nestjs.com/" target="_blank" rel="noreferrer">NestJS Docs</a>, 'The official guide'],
        [<a href="https://docs.nestjs.com/faq/request-lifecycle" target="_blank" rel="noreferrer">Request Lifecycle</a>, 'The exact order, including global vs route-level'],
        [<a href="https://docs.nestjs.com/fundamentals/injection-scopes" target="_blank" rel="noreferrer">Injection Scopes</a>, 'When request scope is worth it'],
        [<a href="https://docs.nestjs.com/migration-guide" target="_blank" rel="noreferrer">Migration Guide</a>, 'Upgrading between majors'],
      ]}
    />
  );
}

const nestjs: Topic = {
  id: 'nestjs',
  title: 'NestJS',
  badge: { text: 'NE', color: '#e0234e' },
  group: 'Backend',
  summary: 'The request lifecycle, modules and dependency injection, validation and recipes for NestJS 12.',
  updated: 'December 2026',
  sections: [
    { id: 'lifecycle', title: 'The Request Lifecycle', summary: 'Follow a request through middleware, guards, interceptors and pipes.', keywords: 'request lifecycle middleware guards interceptors pipes controller service exception filter order', Content: Lifecycle },
    { id: 'modules', title: 'Modules and Dependency Injection', summary: 'Providers, imports, exports and scopes.', keywords: 'module provider injectable dependency injection di imports exports scope request transient', Content: Modules },
    { id: 'validation', title: 'Validation', summary: 'DTOs, ValidationPipe and Standard Schema.', keywords: 'validation dto class-validator validationpipe whitelist transform zod standard schema', Content: Validation },
    { id: 'recipes', title: 'Recipes', summary: 'A roles guard, a timing interceptor and a unit test.', keywords: 'guard roles reflector interceptor logging test testing module mock', Content: Recipes },
    { id: 'version', title: 'What’s New in v12', summary: 'ESM, Node requirements and upgrading.', keywords: 'nestjs 12 esm upgrade node typescript observe', Content: Version },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common NestJS mistakes.', keywords: 'mistakes whitelist circular dependency request scope shutdown', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official docs.', keywords: 'links nestjs docs', Content: Reading },
  ],
};

export default nestjs;
