/** Topic: CORS (Cross-Origin Resource Sharing). */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { CorsSimulator } from './CorsSimulator';

function Receptionist() {
  return (
    <>
      <Analogy>
        The browser is a strict receptionist. When a page from one company wants to read data from another, the
        receptionist phones the other company and asks: “Do you let <em>them</em> see this?” Server-to-server calls have
        no receptionist, so CORS never applies to them.
      </Analogy>
      <h3>Same Origin or Not?</h3>
      <p className="muted">
        An origin is scheme + host + port. Compared with <code>https://app.example.com</code>:
      </p>
      <DataTable
        head={['URL', 'Same Origin?', 'Why']}
        rows={[
          [<code>https://app.example.com/orders</code>, '✓ Yes', 'Only the path differs'],
          [<code>http://app.example.com</code>, '✕ No', 'Different scheme'],
          [<code>https://api.example.com</code>, '✕ No', 'Different host, even on the same domain'],
          [<code>https://app.example.com:8443</code>, '✕ No', 'Different port'],
        ]}
      />
    </>
  );
}

function Simulator() {
  return (
    <>
      <CorsSimulator />
      <Callout tone="warn" title="CORS Protects Readers, Not Servers">
        <p>
          Try “Classic Error”: the API still runs the request; only the <em>response</em> is hidden. CORS doesn’t stop
          requests reaching your server, so you still need CSRF protection and auth.
        </p>
      </Callout>
    </>
  );
}

function Preflight() {
  return (
    <>
      <Analogy>A simple request is a postcard: the receptionist just sends it. Anything unusual needs a phone call first.</Analogy>
      <DataTable
        head={['Sent Straight Away (Simple)', 'Needs a Preflight']}
        rows={[
          ['GET, HEAD, POST', 'PUT, PATCH, DELETE'],
          ['Content-Type: text/plain, form data', 'Content-Type: application/json'],
          ['Only basic headers', 'Authorization or any custom header'],
        ]}
      />
      <p className="muted">
        Cache the preflight answer with <code>Access-Control-Max-Age</code> to save the extra round trip.
      </p>
    </>
  );
}

function HeaderSheet() {
  return (
    <DataTable
      head={['Response Header', 'Means', 'Example']}
      rows={[
        [<code>Access-Control-Allow-Origin</code>, 'Who may read the response', <code>https://app.example.com</code>],
        [<code>Access-Control-Allow-Methods</code>, 'Methods allowed after a preflight', <code>GET, POST, PUT, DELETE</code>],
        [<code>Access-Control-Allow-Headers</code>, 'Request headers allowed', <code>Content-Type, Authorization</code>],
        [<code>Access-Control-Allow-Credentials</code>, 'Cookies may be sent and read', <code>true</code>],
        [<code>Access-Control-Expose-Headers</code>, 'Extra response headers JS may read', <code>X-Total-Count</code>],
        [<code>Access-Control-Max-Age</code>, 'Seconds to cache the preflight', <code>600</code>],
        [<code>Vary: Origin</code>, 'Caches must store one copy per origin', 'Required when the origin is echoed'],
      ]}
    />
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · Express (cors package)"
        code={`
          import cors from 'cors';

          app.use(cors({
            origin: ['https://app.example.com'],   // an allowlist, never "reflect any origin"
            methods: ['GET', 'POST', 'PUT', 'DELETE'],
            allowedHeaders: ['Content-Type', 'Authorization'],
            credentials: true,                       // only if you need cookies
            maxAge: 600,
          }));
        `}
      />
      <CodeBlock
        label="nginx"
        code={`
          map $http_origin $cors_origin {
            default "";
            "https://app.example.com" $http_origin;
          }

          location /api/ {
            add_header Access-Control-Allow-Origin $cors_origin always;
            add_header Access-Control-Allow-Credentials true always;
            add_header Vary Origin always;
            if ($request_method = OPTIONS) {
              add_header Access-Control-Allow-Origin $cors_origin;
              add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE";
              add_header Access-Control-Allow-Headers "Content-Type, Authorization";
              add_header Access-Control-Max-Age 600;
              return 204;
            }
          }
        `}
      />
      <CodeBlock
        label="TypeScript · the browser side"
        code={`
          const response = await fetch('https://api.other.com/orders', {
            method: 'POST',
            credentials: 'include', // send cookies; needs Allow-Credentials and an exact origin
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item: 'book' }),
          });
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Reflecting any Origin', severity: 'Critical', like: 'A receptionist who says “yes” to every caller, including with your cookies.', fix: 'Compare against an allowlist of exact origins.' },
  { name: 'Treating CORS as security', severity: 'High', like: 'Thinking a receptionist stops letters arriving. They only stop replies being read.', fix: 'Authenticate every request and use CSRF protection.' },
  { name: 'Allowing the null origin', severity: 'High', like: 'Trusting a caller who won’t give a name: sandboxed pages and files say “null”.', fix: 'Never put null in the allowlist.' },
  { name: 'Forgetting Vary: Origin', severity: 'Medium', like: 'A shop handing out a parcel labelled for someone else.', fix: 'Send Vary: Origin whenever the header depends on the origin.' },
  { name: 'Fixing it in the browser', severity: 'Medium', like: 'Asking the caller to change, when the answer must come from the company called.', fix: 'CORS is set by the API’s response headers. Or proxy through your own origin.' },
  { name: 'Missing OPTIONS handling', severity: 'Medium', like: 'Nobody answers the phone, so the call never happens.', fix: 'Make sure OPTIONS reaches your CORS middleware, before auth.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS" target="_blank" rel="noreferrer">MDN: CORS</a>, 'The complete guide with every header'],
        [<a href="https://portswigger.net/web-security/cors" target="_blank" rel="noreferrer">PortSwigger: CORS</a>, 'Misconfigurations and how they’re exploited'],
        [<a href="https://fetch.spec.whatwg.org/#http-cors-protocol" target="_blank" rel="noreferrer">Fetch Standard</a>, 'The exact rules browsers follow'],
      ]}
    />
  );
}

const cors: Topic = {
  id: 'cors',
  title: 'CORS',
  badge: { text: 'CO', color: '#ff9f0a' },
  group: 'Web',
  summary: 'Why the browser blocks some cross-site requests, and how to allow the right ones.',
  updated: 'December 2026',
  sections: [
    { id: 'receptionist', title: 'The Receptionist', summary: 'What an origin is, and who enforces CORS.', keywords: 'cors same origin policy origin scheme host port what is', Content: Receptionist },
    { id: 'simulator', title: 'Try It: CORS Simulator', summary: 'Change the request and the headers; watch the browser decide.', keywords: 'simulator demo blocked by cors policy error preflight credentials', Content: Simulator },
    { id: 'preflight', title: 'Simple vs Preflighted', summary: 'When the browser asks first.', keywords: 'preflight options simple request content-type json authorization max-age', Content: Preflight },
    { id: 'headers', title: 'Header Cheat Sheet', summary: 'Every CORS response header in one table.', keywords: 'access-control-allow-origin allow-methods allow-headers allow-credentials expose-headers max-age vary', Content: HeaderSheet },
    { id: 'recipes', title: 'Server Recipes', summary: 'Express, nginx and the fetch call.', keywords: 'express cors nginx fetch credentials include code example', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six classic misconfigurations.', keywords: 'security mistakes reflect origin null vary csrf', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Guides and the spec.', keywords: 'links mdn portswigger fetch spec', Content: Reading },
  ],
};

export default cors;
