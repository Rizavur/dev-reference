/** Topic: HTTP status codes. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { StatusPicker } from './StatusPicker';

const FAMILIES = [
  { range: '1xx', colour: 'c-gray', name: 'Informational', like: '“Still cooking…”' },
  { range: '2xx', colour: 'c-green', name: 'Success', like: '“Here’s your meal.”' },
  { range: '3xx', colour: 'c-sky', name: 'Redirection', like: '“We moved: go to the other branch.”' },
  { range: '4xx', colour: 'c-orange', name: 'Client error', like: '“You ordered something we can’t make.”' },
  { range: '5xx', colour: 'c-red', name: 'Server error', like: '“The kitchen is on fire.”' },
] as const;

function Families() {
  return (
    <>
      <Analogy>A status code is the waiter’s first word. The first digit tells you the mood before you hear the rest.</Analogy>
      <ul className="families">
        {FAMILIES.map((f) => (
          <li key={f.range} className={f.colour}>
            <span className="family-range">{f.range}</span>
            <b>{f.name}</b>
            <span className="muted-inline">{f.like}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Picker() {
  return <StatusPicker />;
}

function Confusions() {
  return (
    <>
      <DataTable
        head={['Often Mixed Up', 'The Difference']}
        rows={[
          ['401 vs 403', '401: we don’t know who you are. 403: we know, and the answer is no.'],
          ['400 vs 422', '400: can’t even read it. 422: read it fine, but it breaks the rules.'],
          ['404 vs 403', 'Return 404 for private things, so you don’t reveal they exist.'],
          ['301/302 vs 308/307', '308 and 307 keep the method and body; 301 and 302 may turn a POST into a GET.'],
          ['500 vs 503', '500: a bug. 503: temporarily unavailable, try again later.'],
          ['200 with an error body', 'Don’t. Clients, caches and monitoring trust the status code.'],
        ]}
      />
    </>
  );
}

function CheatSheet() {
  return (
    <DataTable
      head={['Code', 'Name', 'Typical Use']}
      rows={[
        ['200', 'OK', 'GET returned data; PUT/PATCH succeeded with a body'],
        ['201', 'Created', 'POST created something; send a Location header'],
        ['202', 'Accepted', 'Queued for background work'],
        ['204', 'No Content', 'DELETE succeeded; nothing to return'],
        ['301 / 308', 'Moved Permanently', 'Old URL → new URL for good'],
        ['302 / 307', 'Found / Temporary Redirect', 'Temporarily elsewhere'],
        ['304', 'Not Modified', 'The cached copy is still current'],
        ['400', 'Bad Request', 'Malformed input'],
        ['401', 'Unauthorized', 'Missing or invalid credentials'],
        ['403', 'Forbidden', 'Authenticated but not allowed'],
        ['404', 'Not Found', 'No such resource'],
        ['409', 'Conflict', 'Duplicate, or edited by someone else first'],
        ['422', 'Unprocessable Content', 'Validation failed'],
        ['429', 'Too Many Requests', 'Rate limited; send Retry-After'],
        ['500', 'Internal Server Error', 'Unexpected failure'],
        ['502 / 504', 'Bad Gateway / Gateway Timeout', 'An upstream service failed or was too slow'],
        ['503', 'Service Unavailable', 'Overloaded or in maintenance'],
      ]}
    />
  );
}

function ErrorBodies() {
  return (
    <>
      <Analogy>The status code is the headline; the body is the article that explains it.</Analogy>
      <CodeBlock
        label="HTTP · Problem Details (RFC 9457)"
        code={`
          HTTP/1.1 422 Unprocessable Content
          Content-Type: application/problem+json

          {
            "type": "https://example.com/problems/invalid-booking",
            "title": "Booking is invalid",
            "status": 422,
            "detail": "Party size must be between 1 and 12.",
            "errors": [{ "field": "partySize", "message": "Must be 1–12" }]
          }
        `}
      />
      <Callout title="Keep Secrets Out">
        <p>Never put stack traces, SQL or internal hostnames in error bodies. Log them server-side with a request ID instead.</p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: '200 for everything', severity: 'High', like: 'A waiter who smiles and says “Great!” while handing you an empty plate.', fix: 'Use the status that matches what happened.' },
  { name: 'Leaking internals in 500s', severity: 'High', like: 'Showing diners the fire extinguisher manual.', fix: 'Generic message to clients; details in your logs.' },
  { name: '403 for private resources', severity: 'Medium', like: 'Saying “you can’t see that secret room” and confirming it exists.', fix: 'Return 404 when existence itself is private.' },
  { name: '429 without Retry-After', severity: 'Medium', like: '“Slow down!” without saying for how long.', fix: 'Send Retry-After so clients back off correctly.' },
  { name: '302 after a POST', severity: 'Medium', like: 'Sending a parcel back as a postcard.', fix: 'Use 303 to show a page, or 307/308 to keep the POST.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status" target="_blank" rel="noreferrer">MDN: Status Codes</a>, 'Every code with examples'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9110#name-status-codes" target="_blank" rel="noreferrer">RFC 9110</a>, 'The official definitions'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9457" target="_blank" rel="noreferrer">RFC 9457</a>, 'Problem Details: a standard error body'],
      ]}
    />
  );
}

const httpStatus: Topic = {
  id: 'http-status',
  title: 'HTTP Status Codes',
  badge: { text: '200', color: '#64d2ff' },
  group: 'Web',
  summary: 'Picking the right status code, and what each one tells the client.',
  updated: 'December 2026',
  sections: [
    { id: 'families', title: 'The Five Families', summary: 'The first digit says it all.', keywords: 'status code families 1xx 2xx 3xx 4xx 5xx overview', Content: Families },
    { id: 'picker', title: 'Which Code Should I Return?', summary: 'Answer a few questions, get the code.', keywords: 'decision helper picker choose status code which', Content: Picker },
    { id: 'confusions', title: 'Commonly Confused', summary: '401 vs 403, 400 vs 422, and friends.', keywords: '401 403 400 422 404 301 302 307 308 500 503 difference', Content: Confusions },
    { id: 'cheat-sheet', title: 'Cheat Sheet', summary: 'The codes you’ll actually use.', keywords: 'cheat sheet list 200 201 204 304 404 409 429 500 502 504', Content: CheatSheet },
    { id: 'error-bodies', title: 'Error Bodies', summary: 'A standard shape for error responses.', keywords: 'problem details rfc 9457 error response json body', Content: ErrorBodies },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Five common status-code mistakes.', keywords: 'mistakes 200 error leak retry-after 302 post', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'MDN and the specs.', keywords: 'links mdn rfc 9110 9457', Content: Reading },
  ],
};

export default httpStatus;
