/** Topic: HTTP caching. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { CacheSimulator } from './CacheSimulator';

function MilkCarton() {
  return (
    <>
      <Analogy>
        <code>Cache-Control</code> is the best-before date on a milk carton. The <code>ETag</code> is its batch number:
        once the date passes, you ask the shop “is batch 42 still current?” and usually hear “yes, keep it” (304)
        instead of buying a new carton.
      </Analogy>
      <CacheSimulator />
      <Callout title="Try This">
        <p>
          With <strong>max-age</strong>: load, deploy v2, load again. You still see v1 until it goes stale. That’s why
          files that change need either short lifetimes or new file names.
        </p>
      </Callout>
    </>
  );
}

function Directives() {
  return (
    <DataTable
      head={['Cache-Control', 'Means', 'Like']}
      rows={[
        [<code>no-store</code>, 'Never keep a copy', 'Shredding the letter after reading'],
        [<code>no-cache</code>, 'Keep it, but check before every use', 'Checking the batch number every time'],
        [<code>max-age=N</code>, 'Fresh for N seconds', 'Best before in N seconds'],
        [<code>s-maxage=N</code>, 'Like max-age, for shared caches (CDNs)', 'A different date for the shop'],
        [<code>private</code>, 'Only the user’s browser may keep it', 'Personal mail: not for the shop shelf'],
        [<code>public</code>, 'Shared caches may keep it too', 'Fine to stock in the shop'],
        [<code>stale-while-revalidate=N</code>, 'Serve stale for N s while refreshing behind', 'Drink it, and buy a new one on the way'],
        [<code>immutable</code>, 'Will never change; don’t even check', 'A sealed tin'],
      ]}
    />
  );
}

function Validators() {
  return (
    <>
      <Analogy>Revalidating is asking “still batch 42?”: a tiny question instead of a whole new carton.</Analogy>
      <CodeBlock
        label="HTTP · first response, then a revalidation"
        code={`
          HTTP/1.1 200 OK
          Cache-Control: no-cache
          ETag: "v42"

          … later …

          GET /app.css
          If-None-Match: "v42"

          HTTP/1.1 304 Not Modified      ← no body: keep using your copy
        `}
      />
      <DataTable
        head={['Validator', 'Sent Back As', 'Notes']}
        rows={[
          [<code>ETag</code>, <code>If-None-Match</code>, 'Any string that changes when the content does. Preferred.'],
          [<code>Last-Modified</code>, <code>If-Modified-Since</code>, 'A date; one-second precision.'],
        ]}
      />
    </>
  );
}

function Recipes() {
  return (
    <>
      <DataTable
        head={['What', 'Cache-Control', 'Why']}
        rows={[
          ['Hashed assets (app.3f9a1c.js)', <code>public, max-age=31536000, immutable</code>, 'A new version gets a new name, so cache forever'],
          ['HTML pages', <code>no-cache</code>, 'Always check, so new deploys show up at once'],
          ['Public API data', <code>public, max-age=60, stale-while-revalidate=300</code>, 'Fast, and never more than a little old'],
          ['Per-user API data', <code>private, no-cache</code>, 'Never stored by CDNs; checked each time'],
          ['Secrets (tokens, banking)', <code>no-store</code>, 'Never written to disk'],
        ]}
      />
      <CodeBlock
        label="TypeScript · Express"
        code={`
          // Hashed build output: cache for a year
          app.use('/assets', express.static('dist/assets', { immutable: true, maxAge: '1y' }));

          // HTML: always revalidate
          app.get('*', (req, res) => {
            res.set('Cache-Control', 'no-cache');
            res.sendFile('dist/index.html', { root: '.' });
          });
        `}
      />
    </>
  );
}

function Cdn() {
  return (
    <>
      <Analogy>The CDN is a corner shop stocking copies near customers. Vary tells it which customers need different copies.</Analogy>
      <DataTable
        head={['Header', 'Use It For']}
        rows={[
          [<code>s-maxage</code>, 'A longer life on the CDN than in browsers'],
          [<code>Vary: Accept-Encoding</code>, 'Separate gzip and Brotli copies'],
          [<code>Vary: Origin</code>, 'Responses whose CORS headers depend on the origin'],
          [<code>Vary: Cookie</code>, 'Usually a mistake: one copy per user. Use private instead'],
        ]}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Caching personal data publicly', severity: 'Critical', like: 'Putting someone’s mail on the shop shelf for anyone to take.', fix: 'Use private (or no-store) for anything per-user.' },
  { name: 'Long max-age on unhashed files', severity: 'High', like: 'Printing a one-year best-before on milk you’ll change next week.', fix: 'Hash file names, or use no-cache.' },
  { name: 'Caching index.html for long', severity: 'High', like: 'A menu board that never updates, pointing to dishes you no longer make.', fix: 'Serve HTML with no-cache.' },
  { name: 'no-cache meaning “don’t cache”', severity: 'Medium', like: 'Thinking “check the date” means “throw it away”.', fix: 'Use no-store to forbid storing.' },
  { name: 'No validators', severity: 'Medium', like: 'No batch number, so every check means buying a new carton.', fix: 'Send an ETag so revalidation can return 304.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching" target="_blank" rel="noreferrer">MDN: HTTP Caching</a>, 'The full guide'],
        [<a href="https://web.dev/articles/http-cache" target="_blank" rel="noreferrer">web.dev: HTTP Cache</a>, 'Practical recipes for sites'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9111" target="_blank" rel="noreferrer">RFC 9111</a>, 'The HTTP caching spec'],
      ]}
    />
  );
}

const caching: Topic = {
  id: 'caching',
  title: 'HTTP Caching',
  badge: { text: 'HC', color: '#30d158' },
  group: 'Web',
  summary: 'Making sites fast without serving stale or private data.',
  updated: 'December 2026',
  sections: [
    { id: 'milk', title: 'Best-Before Dates', summary: 'Try each policy: load, wait, deploy, load again.', keywords: 'cache-control simulator max-age no-cache no-store stale-while-revalidate immutable demo', Content: MilkCarton },
    { id: 'directives', title: 'Directive Cheat Sheet', summary: 'Every Cache-Control directive you’ll use.', keywords: 'cache-control directives private public s-maxage max-age', Content: Directives },
    { id: 'validators', title: 'ETags and 304s', summary: 'Asking “has it changed?” instead of downloading again.', keywords: 'etag last-modified if-none-match if-modified-since 304 not modified revalidate', Content: Validators },
    { id: 'recipes', title: 'Recipes by File Type', summary: 'What to send for assets, HTML and APIs.', keywords: 'recipe hashed assets html api express static cache busting', Content: Recipes },
    { id: 'cdn', title: 'CDNs and Vary', summary: 'Shared caches and keeping copies apart.', keywords: 'cdn shared cache s-maxage vary accept-encoding origin cookie', Content: Cdn },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Five classic caching mistakes.', keywords: 'mistakes private data stale index.html no-cache misunderstanding', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Guides and the spec.', keywords: 'links mdn web.dev rfc 9111', Content: Reading },
  ],
};

export default caching;
