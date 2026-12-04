/** Topic: cookies, sessions and browser storage. */
import {
  Analogy,
  Callout,
  CodeBlock,
  DataTable,
  FlowStepper,
  MistakeGrid,
  type FlowStep,
  type Lane,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';
import { FlagLab } from './FlagLab';

function Cloakroom() {
  return (
    <>
      <Analogy>
        A cookie is a cloakroom ticket: the server hands it to your browser, and the browser shows it on every visit. The
        session is your coat, kept behind the counter. The ticket only says “No. 123”, so losing it is bad, but it
        doesn’t contain the coat.
      </Analogy>
      <DataTable
        head={['', 'Cookie', 'Session', 'localStorage']}
        rows={[
          ['Lives in', 'The browser', 'The server (Redis, database)', 'The browser'],
          ['Holds', 'A small value, usually a session ID (max ~4 KB)', 'User ID, roles, cart…', 'Any strings (~5 MB)'],
          ['Sent to the server', 'Automatically, on every matching request', '— (looked up by ID)', 'Never, unless your code sends it'],
          ['Readable by JavaScript', 'Not if HttpOnly', 'No', 'Yes, by any script on the page'],
          ['Good for', 'Session IDs, preferences', 'Anything about the logged-in user', 'Non-secret UI state (theme, drafts)'],
        ]}
      />
    </>
  );
}

const LANES: readonly Lane[] = [
  { id: 'browser', label: 'Browser' },
  { id: 'server', label: 'Server' },
  { id: 'store', label: 'Session Store' },
];

const STEPS: readonly FlowStep[] = [
  { from: 'browser', to: 'server', label: 'POST /login  { email, password }', title: 'Log In', text: 'The browser sends the credentials once.' },
  { from: 'server', to: 'store', label: 'SET session:abc123 = { userId: 7 }  TTL 7d', title: 'Create the Session', text: 'The server checks the password, makes a long random ID and stores what it needs to remember.', colour: 'orange' },
  { from: 'server', to: 'browser', label: 'Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax', title: 'Hand Over the Ticket', text: 'Only the random ID goes to the browser. It stores it for this site.', colour: 'green' },
  { from: 'browser', to: 'server', label: 'GET /orders   Cookie: sid=abc123', title: 'Every Later Request', text: 'The browser attaches the cookie automatically. Your code never touches it.' },
  { from: 'server', to: 'store', label: 'GET session:abc123 → { userId: 7 }', title: 'Look It Up', text: 'The server swaps the ticket for the coat: now it knows who you are.', colour: 'orange' },
  { from: 'browser', to: 'server', label: 'POST /logout', title: 'Log Out', text: 'The user asks to log out.', colour: 'purple' },
  { from: 'server', to: 'store', label: 'DEL session:abc123  + Set-Cookie: sid=; Max-Age=0', title: 'Destroy Both', text: 'Deleting the session makes the ticket worthless at once, even if someone copied it. Clearing the cookie tidies the browser.', colour: 'red' },
];

function RoundTrip() {
  return (
    <>
      <Analogy>Hand in the coat, get a ticket, show the ticket each time, and at the end the coat is thrown away so the ticket means nothing.</Analogy>
      <FlowStepper lanes={LANES} steps={STEPS} />
    </>
  );
}

function Flags() {
  return (
    <>
      <Analogy>Cookie flags are the rules printed on the ticket: “staff only”, “valid in this building only”, “not transferable”.</Analogy>
      <FlagLab />
      <DataTable
        head={['Attribute', 'Does', 'Use']}
        rows={[
          [<code>HttpOnly</code>, 'Hides it from document.cookie', 'Always for session cookies'],
          [<code>Secure</code>, 'Only sent over HTTPS', 'Always in production'],
          [<code>SameSite</code>, 'Controls sending on cross-site requests', 'Lax by default; None (+ Secure) only for real cross-site needs'],
          [<code>Max-Age / Expires</code>, 'How long it lives; without it, gone when the browser closes', '“Remember me” = a longer Max-Age'],
          [<code>Domain</code>, 'Which hosts get it; leave it out to lock it to this exact host', 'Only set it to share with subdomains'],
          [<code>Path</code>, 'Which paths get it', 'Usually /'],
          [<><code>__Host-</code> prefix</>,'Browser enforces Secure, Path=/ and no Domain', '__Host-sid for the strictest session cookie'],
        ]}
      />
    </>
  );
}

function VsJwt() {
  return (
    <>
      <Analogy>A session is a coat-check ticket: the counter keeps your coat. A JWT is a signed wristband: everything is written on it, nobody needs to look anything up, but you can’t take it back until it expires.</Analogy>
      <DataTable
        head={['', 'Server Session', 'JWT (Stateless)']}
        rows={[
          ['State lives', 'On the server', 'Inside the token'],
          ['Each request', 'One store lookup (fast with Redis)', 'Verify a signature, no lookup'],
          ['Log out / ban now', '✓ Delete the session', '✕ Valid until exp (unless you add a denylist)'],
          ['Size on the wire', 'Tiny ID', 'Hundreds of bytes'],
          ['Best for', 'Your own web app (Nuxt, Better Auth)', 'Service-to-service, third-party APIs, mobile'],
        ]}
      />
      <Callout title="Not Either/Or">
        <p>
          “Cookie vs JWT” is a false choice: a cookie is <i>where</i> a value is carried; a session ID or a JWT is{' '}
          <i>what</i> is carried. Many apps put a short-lived JWT in an HttpOnly cookie.
        </p>
      </Callout>
    </>
  );
}

function InYourStack() {
  return (
    <>
      <CodeBlock
        label="TypeScript · Nuxt server route (h3) setting a session cookie"
        code={`
          // server/api/login.post.ts
          export default defineEventHandler(async (event) => {
            const { email, password } = await readBody(event);
            const user = await verifyPassword(email, password);       // throws 401 if wrong
            const sid = crypto.randomUUID();
            await useStorage('redis').setItem(\`session:\${sid}\`, { userId: user.id }, { ttl: 60 * 60 * 24 * 7 });

            setCookie(event, '__Host-sid', sid, {
              httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
            });
            return { ok: true };
          });
        `}
      />
      <CodeBlock
        label="TypeScript · calling an API on another origin with cookies"
        code={`
          // Frontend: ask the browser to include cookies
          await fetch('https://api.acme.sg/orders', { credentials: 'include' });

          // NestJS (api.acme.sg): allow it explicitly; '*' is not allowed with credentials
          app.enableCors({ origin: 'https://shop.acme.sg', credentials: true });
          app.use(cookieParser());
          // In a guard: req.cookies['__Host-sid']
        `}
      />
      <p className="muted">
        With Better Auth you don’t write this yourself: it creates the session row and sets the cookie for you, with
        these flags by default.
      </p>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Tokens in localStorage', severity: 'High', like: 'Leaving your ticket on the counter where any passer-by can read it.', fix: 'HttpOnly cookie for session IDs and tokens.' },
  { name: 'Missing HttpOnly or Secure', severity: 'Critical', like: 'A ticket anyone can photograph.', fix: 'HttpOnly; Secure on every session cookie.' },
  { name: 'Not rotating the ID on login', severity: 'High', like: 'Keeping the ticket a stranger handed you before you checked in (session fixation).', fix: 'Issue a new session ID after login and privilege changes.' },
  { name: 'Logout that only clears the cookie', severity: 'High', like: 'Tearing up your ticket while the coat stays claimable.', fix: 'Delete the session on the server too.' },
  { name: 'Guessable session IDs', severity: 'Critical', like: 'Tickets numbered 1, 2, 3…', fix: 'At least 128 bits from a secure random generator.' },
  { name: 'SameSite=None without need', severity: 'Medium', like: 'Honouring the ticket when a stranger hands it in.', fix: 'Lax by default; None only for real cross-site embeds, with CSRF tokens.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies" target="_blank" rel="noreferrer">MDN: Using HTTP Cookies</a>, 'Every attribute, explained'],
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP Session Management</a>, 'IDs, expiry, rotation and logout'],
        [<a href="https://web.dev/articles/samesite-cookies-explained" target="_blank" rel="noreferrer">SameSite Cookies Explained</a>, 'Lax vs Strict vs None, with examples'],
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP CSRF Prevention</a>, 'When SameSite isn’t enough'],
      ]}
    />
  );
}

const cookies: Topic = {
  id: 'cookies',
  title: 'Cookies & Sessions',
  badge: { text: 'Ck', color: '#a2845e' },
  group: 'Security',
  summary: 'How browsers remember you: cookies, server sessions, the flags that protect them, and sessions vs JWTs.',
  updated: 'December 2026',
  sections: [
    { id: 'cloakroom', title: 'Ticket and Coat', summary: 'Cookies vs sessions vs localStorage.', keywords: 'cookie session localstorage sessionstorage difference what is browser storage', Content: Cloakroom },
    { id: 'round-trip', title: 'The Round Trip', summary: 'Log in, browse and log out, step by step.', keywords: 'set-cookie cookie header login logout session id store redis flow', Content: RoundTrip },
    { id: 'flags', title: 'Cookie Flags', summary: 'Toggle flags and watch attacks fail.', keywords: 'httponly secure samesite lax strict none max-age expires domain path __host- xss csrf', Content: Flags },
    { id: 'vs-jwt', title: 'Sessions vs JWTs', summary: 'Stateful vs stateless.', keywords: 'session vs jwt stateless stateful revoke logout', Content: VsJwt },
    { id: 'stack', title: 'In Your Stack', summary: 'Nuxt setCookie, NestJS and cross-origin cookies.', keywords: 'nuxt h3 setcookie usecookie nestjs cookie-parser cors credentials include better auth', Content: InYourStack },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six session mistakes.', keywords: 'mistakes localstorage session fixation logout random id samesite', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'MDN and OWASP.', keywords: 'links mdn owasp samesite csrf', Content: Reading },
  ],
};

export default cookies;
