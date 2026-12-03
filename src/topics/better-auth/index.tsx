/**
 * Topic: Better Auth (v1.7). Sessions, setup with Nuxt + Prisma, NestJS, plugins, and how it
 * compares with OAuth providers and hosted auth.
 */
import { useState } from 'react';
import {
  Analogy,
  Callout,
  CodeBlock,
  DataTable,
  FlowStepper,
  MistakeGrid,
  SegmentedControl,
  type FlowStep,
  type Lane,
  type Mistake,
  type SegmentOption,
} from '../../components/ui';
import type { Topic } from '../types';

const LANES: readonly Lane[] = [
  { id: 'browser', label: 'Browser' },
  { id: 'app', label: 'Your App' },
  { id: 'auth', label: '/api/auth' },
  { id: 'db', label: 'Database' },
];

type Flow = 'sign-in' | 'request' | 'cached';

const FLOWS: Record<Flow, { label: string; steps: FlowStep[] }> = {
  'sign-in': {
    label: 'Sign In',
    steps: [
      { from: 'browser', to: 'auth', label: 'POST /api/auth/sign-in/email', title: 'Send Credentials', text: 'authClient.signIn.email() posts the email and password to Better Auth’s handler, mounted inside your own app.' },
      { from: 'auth', to: 'db', label: 'SELECT user, account · verify hash', title: 'Check the Password', text: 'Better Auth loads the user and their credential account, and verifies the password hash.', colour: 'purple' },
      { from: 'auth', to: 'db', label: 'INSERT session (token, expiresAt, ip, userAgent)', title: 'Create a Session', text: 'A session row is stored in your database: you can list, revoke or expire it at any time.', colour: 'purple' },
      { from: 'auth', to: 'browser', label: 'Set-Cookie: session_token (HttpOnly, Secure)', title: 'Hand Over the Ticket', text: 'The browser gets an HttpOnly cookie holding a signed session token. JavaScript can’t read it, so XSS can’t steal it.', colour: 'green' },
    ],
  },
  request: {
    label: 'Later Request',
    steps: [
      { from: 'browser', to: 'app', label: 'GET /dashboard  (cookie sent automatically)', title: 'Cookie Travels Along', text: 'Every request to your domain carries the session cookie.' },
      { from: 'app', to: 'auth', label: 'auth.api.getSession({ headers })', title: 'Ask Who This Is', text: 'Your server code (Nuxt route, NestJS guard) asks Better Auth for the session.', colour: 'purple' },
      { from: 'auth', to: 'db', label: 'SELECT session JOIN user WHERE token = …', title: 'Look It Up', text: 'Without caching, each check is one database lookup: always up to date, so revoking works instantly.', colour: 'orange' },
      { from: 'app', to: 'browser', label: '200 · page for this user', title: 'Respond', text: 'The session gives you the user and their roles to authorise the request.', colour: 'green' },
    ],
  },
  cached: {
    label: 'With Cookie Cache',
    steps: [
      { from: 'browser', to: 'app', label: 'GET /dashboard  (session + cache cookies)', title: 'Two Cookies', text: 'With session.cookieCache enabled, a second short-lived signed cookie carries a copy of the session.' },
      { from: 'app', to: 'auth', label: 'getSession → verify the cache cookie’s signature', title: 'Check the Copy', text: 'If the cached copy is valid and not expired, no database call is needed.', colour: 'purple' },
      { from: 'app', to: 'browser', label: '200 · no database round trip', title: 'Faster', text: 'Trade-off: a revoked session can keep working until the cache cookie expires (its maxAge, often a few minutes).', colour: 'green' },
    ],
  },
};

const FLOW_OPTIONS: readonly SegmentOption<Flow>[] = (Object.keys(FLOWS) as Flow[]).map((f) => ({ value: f, label: FLOWS[f].label }));

function SessionFlows() {
  const [flow, setFlow] = useState<Flow>('sign-in');
  return (
    <>
      <SegmentedControl label="Flow" options={FLOW_OPTIONS} value={flow} onChange={setFlow} />
      <FlowStepper key={flow} lanes={LANES} steps={FLOWS[flow].steps} />
    </>
  );
}

function Cloakroom() {
  return (
    <>
      <Analogy>
        Better Auth runs a cloakroom inside your own building. You hand over your coat (sign in), get a numbered ticket
        (session cookie), and the attendant checks the ticket against the rack (database) each time. Lose the ticket
        or have it cancelled, and the coat stays put.
      </Analogy>
      <SessionFlows />
      <DataTable
        head={['', 'Database Sessions (Better Auth default)', 'Stateless JWTs']}
        rows={[
          ['Like', 'A cloakroom ticket checked at the rack', 'A signed wristband anyone can check'],
          ['Log out everywhere', '✓ Delete the session rows', '✕ Wait for tokens to expire'],
          ['Per-request cost', 'A database lookup (or a cookie cache)', 'Just a signature check'],
          ['Best for', 'Web apps on your own domain', 'APIs called by other services'],
        ]}
      />
    </>
  );
}

function Setup() {
  return (
    <>
      <Analogy>Three pieces: the server config (the cloakroom rules), one catch-all route (the counter), and a client (the guest’s ticket wallet).</Analogy>
      <CodeBlock
        label="TypeScript · lib/auth.ts (server)"
        code={`
          import { betterAuth } from 'better-auth';
          import { prismaAdapter } from 'better-auth/adapters/prisma';
          import { organization, twoFactor } from 'better-auth/plugins';
          import { prisma } from './db';                    // your Prisma 7 client

          export const auth = betterAuth({
            database: prismaAdapter(prisma, { provider: 'postgresql' }),
            emailAndPassword: { enabled: true, requireEmailVerification: true },
            socialProviders: {
              github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! },
            },
            session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
            plugins: [twoFactor(), organization()],
          });
          // BETTER_AUTH_SECRET and BETTER_AUTH_URL come from the environment
        `}
      />
      <CodeBlock
        label="TypeScript · server/api/auth/[...all].ts (Nuxt)"
        code={`
          import { auth } from '~~/lib/auth';

          export default defineEventHandler((event) => auth.handler(toWebRequest(event)));
        `}
      />
      <CodeBlock
        label="TypeScript · lib/auth-client.ts and a page"
        code={`
          import { createAuthClient } from 'better-auth/vue';
          import { organizationClient, twoFactorClient } from 'better-auth/client/plugins';

          export const authClient = createAuthClient({ plugins: [twoFactorClient(), organizationClient()] });

          // In a page: pass useFetch so the session loads during SSR and isn't fetched twice
          const { data: session } = await authClient.useSession(useFetch);
        `}
      />
      <CodeBlock
        label="TypeScript · app/middleware/auth.ts"
        code={`
          import { authClient } from '~~/lib/auth-client';

          export default defineNuxtRouteMiddleware(async (to) => {
            const { data: session } = await authClient.useSession(useFetch);
            if (!session.value) {
              return navigateTo({ path: '/login', query: { redirect: to.fullPath } });   // always return it
            }
          });
        `}
      />
      <CodeBlock
        label="Terminal · create the auth tables"
        code={`
          npx auth generate --adapter prisma    # adds user, session, account, verification models
          npx prisma migrate dev --name auth
        `}
      />
      <Callout tone="warn" title="Prisma 7, Not 8">
        <p>
          Better Auth’s Prisma adapter needs Prisma Client (Prisma 7). Pin <code>prisma</code> and{' '}
          <code>@prisma/client</code> to <code>^7</code> until the adapter supports Prisma 8.
        </p>
      </Callout>
    </>
  );
}

function WithNest() {
  return (
    <>
      <Analogy>NestJS doesn’t run the cloakroom; it just checks tickets at its own door, using the same Better Auth instance.</Analogy>
      <CodeBlock
        label="TypeScript · NestJS with @thallesp/nestjs-better-auth (community library)"
        code={`
          // main.ts: Better Auth parses its own request bodies
          const app = await NestFactory.create(AppModule, { bodyParser: false });

          // app.module.ts: registers the /api/auth routes and a global AuthGuard
          @Module({ imports: [AuthModule.forRoot({ auth })] })
          export class AppModule {}

          // A controller
          @Controller('orders')
          export class OrdersController {
            @Get()
            list(@Session() session: UserSession) {          // 401 if not signed in
              return this.orders.forUser(session.user.id);
            }

            @Get('public')
            @AllowAnonymous()                                 // opt out of the global guard
            featured() { … }
          }
        `}
      />
      <p className="muted">
        Without the library, write a guard that calls <code>auth.api.getSession({'{ headers }'})</code> with the
        request headers and attaches the user. Check the library’s README for the exact decorator names in your version.
      </p>
    </>
  );
}

function Plugins() {
  return (
    <>
      <Analogy>Plugins are extra cloakroom services you switch on: a second ID check, member clubs, an admin desk.</Analogy>
      <DataTable
        head={['Plugin', 'Adds']}
        rows={[
          [<code>twoFactor</code>, 'TOTP apps and backup codes'],
          [<code>passkey</code>, 'Passwordless sign-in with Face ID / Touch ID / security keys'],
          [<><code>magicLink</code>, <code> emailOTP</code></>, 'Sign-in links or one-time codes by email'],
          [<code>organization</code>, 'Teams, members, roles and invitations (multi-tenant apps)'],
          [<code>admin</code>, 'List, ban and impersonate users'],
          [<code>genericOAuth</code>, 'Any OAuth 2.0 / OIDC provider beyond the built-in social ones'],
          [<code>jwt</code>, 'Issue JWTs (with a JWKS endpoint) for other services to verify'],
          [<code>apiKey</code>, 'API keys for machine access'],
        ]}
      />
      <p className="muted">Adding a plugin can add database tables: re-run the generate step and migrate.</p>
    </>
  );
}

function WhereItFits() {
  return (
    <DataTable
      head={['Option', 'You Run It?', 'Users Live In', 'Good When']}
      rows={[
        ['Better Auth', '✓ In your app', 'Your database', 'You want full control and no per-user fees'],
        ['Hosted (Auth0, Clerk, Cognito)', '✕ They do', 'Their service', 'You want SSO, compliance and a UI out of the box'],
        ['Singpass / Corppass', '✕ The government does', 'Government', 'Your users are Singapore residents or businesses'],
        ['Hand-rolled', '✓', 'Your database', 'Almost never: sessions, hashing and CSRF are easy to get wrong'],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Weak or missing BETTER_AUTH_SECRET', severity: 'Critical', like: 'Cloakroom tickets anyone can print at home.', fix: 'A long random secret from your secrets manager, different per environment.' },
  { name: 'Not returning navigateTo()', severity: 'High', like: 'The doorman saying “you can’t come in” and stepping aside anyway.', fix: 'Always return navigateTo(...) in Nuxt middleware.' },
  { name: 'Wrong BETTER_AUTH_URL / trusted origins', severity: 'High', like: 'Tickets valid at a different branch.', fix: 'Set the public base URL and trustedOrigins for every frontend domain.' },
  { name: 'Long cookie cache with instant-revoke needs', severity: 'Medium', like: 'Photocopied tickets that keep working after the original is cancelled.', fix: 'Keep cookieCache maxAge short, or off for sensitive apps.' },
  { name: 'Forgetting to migrate after adding plugins', severity: 'Medium', like: 'Opening a new service desk with no furniture.', fix: 'Run the generate step and a migration whenever plugins change.' },
  { name: 'Checking auth only in the browser', severity: 'High', like: 'A “members only” sign with no one at the door.', fix: 'Verify the session on the server for every protected route and API.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://better-auth.com/docs" target="_blank" rel="noreferrer">Better Auth Docs</a>, 'Installation, concepts and every plugin'],
        [<a href="https://better-auth.com/docs/integrations/nuxt" target="_blank" rel="noreferrer">Nuxt Integration</a>, 'The handler, client and middleware above'],
        [<a href="https://better-auth.com/docs/concepts/session-management" target="_blank" rel="noreferrer">Session Management</a>, 'Expiry, cookie cache and revoking sessions'],
        [<a href="https://github.com/thallesp/nestjs-better-auth" target="_blank" rel="noreferrer">nestjs-better-auth</a>, 'Community NestJS integration'],
      ]}
    />
  );
}

const betterAuth: Topic = {
  id: 'better-auth',
  title: 'Better Auth',
  badge: { text: 'BA', color: '#48484a' },
  group: 'Security',
  summary: 'Self-hosted authentication for TypeScript apps: sessions, Nuxt and NestJS setup, and plugins.',
  updated: 'December 2026',
  sections: [
    { id: 'cloakroom', title: 'The Cloakroom', summary: 'How sign-in and sessions work, step by step.', keywords: 'better auth session cookie database sign in getsession cookie cache jwt vs session', Content: Cloakroom },
    { id: 'setup', title: 'Setup With Nuxt and Prisma', summary: 'Server config, handler, client and middleware.', keywords: 'setup install betterauth prisma adapter nuxt handler auth-client usesession middleware generate migrate', Content: Setup },
    { id: 'nestjs', title: 'With NestJS', summary: 'Checking sessions in a Nest API.', keywords: 'nestjs guard session decorator allowanonymous bodyparser', Content: WithNest },
    { id: 'plugins', title: 'Plugins', summary: '2FA, passkeys, organisations and more.', keywords: 'plugins two factor 2fa passkey magic link email otp organization admin generic oauth jwt api key', Content: Plugins },
    { id: 'where-it-fits', title: 'Where It Fits', summary: 'Better Auth vs hosted auth vs Singpass.', keywords: 'comparison auth0 clerk cognito singpass hosted self-hosted', Content: WhereItFits },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common Better Auth mistakes.', keywords: 'mistakes secret navigateto trusted origins cookie cache migrate server check', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs and integrations.', keywords: 'links better auth docs nuxt nestjs', Content: Reading },
  ],
};

export default betterAuth;
