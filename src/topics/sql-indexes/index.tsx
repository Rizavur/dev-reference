/** Topic: SQL indexes. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { IndexRace } from './IndexRace';
import { PhoneBook } from './PhoneBook';

function BookIndex() {
  return (
    <>
      <Analogy>
        A table without an index is a book without one at the back: to find “Tanaka” you read every page. An index is
        the sorted list at the back that points to the right page.
      </Analogy>
      <IndexRace />
      <DataTable
        head={['Rows in the Table', 'No Index (Average Rows Read)', 'B-Tree Index (Page Reads)']}
        rows={[
          ['1,000', '500', '2–3'],
          ['1,000,000', '500,000', '3–4'],
          ['1,000,000,000', '500,000,000', '4–5'],
        ]}
      />
      <p className="muted">
        Real indexes are B-trees: each page holds hundreds of keys, so even a billion rows is only a few levels deep.
      </p>
    </>
  );
}

function Composite() {
  return (
    <>
      <Analogy>
        A composite index is a phone book sorted by surname, then first name. Great for “Tanaka, Ken”; useless for
        “everyone called Ken”.
      </Analogy>
      <PhoneBook />
      <Callout title="Column Order Rule">
        <p>Put columns you always filter on by equality first, then ranges (dates, prices), then columns only used for sorting.</p>
      </Callout>
    </>
  );
}

function Explain() {
  return (
    <>
      <Analogy>EXPLAIN is asking the librarian how they plan to find your book, before they start.</Analogy>
      <CodeBlock
        label="PostgreSQL · before and after"
        code={`
          EXPLAIN ANALYZE SELECT * FROM users WHERE email = 'ana@example.com';

          -- Before:  Seq Scan on users  (rows=1)  … Rows Removed by Filter: 999999
          --          Execution Time: 182.4 ms

          CREATE INDEX CONCURRENTLY users_email_idx ON users (email);

          -- After:   Index Scan using users_email_idx on users  (rows=1)
          --          Execution Time: 0.05 ms
        `}
      />
      <DataTable
        head={['You See', 'Means']}
        rows={[
          [<code>Seq Scan</code>, 'Reading the whole table. Fine for small tables; a warning sign for big ones.'],
          [<code>Index Scan</code>, 'Jumping via the index, then fetching rows.'],
          [<code>Index Only Scan</code>, 'Everything needed was in the index. Fastest.'],
          [<code>Bitmap Heap Scan</code>, 'Collecting many matches from the index, then reading pages in order.'],
          [<code>Rows Removed by Filter</code>, 'Rows read and thrown away: a big number means a missing index.'],
        ]}
      />
    </>
  );
}

function Tradeoffs() {
  return (
    <>
      <Analogy>Every index is another list to update whenever the book changes.</Analogy>
      <DataTable
        head={['Index It', 'Think Twice']}
        rows={[
          ['Columns in WHERE, JOIN and ORDER BY of frequent queries', 'Tables that are mostly written, rarely read'],
          ['Foreign keys (speeds up joins and deletes)', 'Columns with few distinct values (booleans, status)'],
          ['Columns that must be unique', 'Tiny tables (a scan is already instant)'],
          ['Columns you search case-insensitively (as an expression)', 'Indexes no query uses: they only slow writes'],
        ]}
      />
    </>
  );
}

function Recipes() {
  return (
    <CodeBlock
      label="PostgreSQL · useful kinds of index"
      code={`
        -- Build without locking writes (production tables)
        CREATE INDEX CONCURRENTLY orders_customer_idx ON orders (customer_id);

        -- Uniqueness, enforced and fast
        CREATE UNIQUE INDEX users_email_key ON users (email);

        -- Composite: equality first, then range
        CREATE INDEX orders_customer_date_idx ON orders (customer_id, created_at);

        -- Covering: answer the query from the index alone
        CREATE INDEX orders_status_idx ON orders (status) INCLUDE (total);

        -- Partial: only the rows you actually query
        CREATE INDEX orders_open_idx ON orders (created_at) WHERE status = 'open';

        -- Expression: for WHERE lower(email) = ...
        CREATE INDEX users_email_lower_idx ON users (lower(email));

        -- Find indexes nobody uses
        SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes WHERE idx_scan = 0;
      `}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Wrapping the column in a function', severity: 'High', like: 'Looking up “TANAKA” in an index that lists “Tanaka”.', fix: 'Index the expression, e.g. lower(email), or compare the raw column.' },
  { name: 'Leading wildcard LIKE', severity: 'High', like: 'Finding every surname ending in “son” using an index sorted by first letter.', fix: 'Use full-text or trigram (pg_trgm) indexes for “contains” searches.' },
  { name: 'Wrong column order', severity: 'High', like: 'A phone book sorted by city when you search by surname.', fix: 'Leading columns must match your filters.' },
  { name: 'Mismatched types', severity: 'Medium', like: 'Searching for the number 42 in an index of the text “42”.', fix: 'Compare with values of the column’s own type.' },
  { name: 'Indexing everything', severity: 'Medium', like: 'A book with ten indexes, each reprinted on every edit.', fix: 'Add indexes for real queries; drop unused ones.' },
  { name: 'CREATE INDEX on a live table', severity: 'Medium', like: 'Closing the library to re-sort the catalogue.', fix: 'Use CREATE INDEX CONCURRENTLY (Postgres) or online DDL (MySQL).' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://use-the-index-luke.com/" target="_blank" rel="noreferrer">Use The Index, Luke!</a>, 'The best free book on SQL indexing'],
        [<a href="https://www.postgresql.org/docs/current/indexes.html" target="_blank" rel="noreferrer">PostgreSQL: Indexes</a>, 'Every index type and option'],
        [<a href="https://www.postgresql.org/docs/current/using-explain.html" target="_blank" rel="noreferrer">PostgreSQL: Using EXPLAIN</a>, 'Reading query plans'],
      ]}
    />
  );
}

const sqlIndexes: Topic = {
  id: 'sql-indexes',
  title: 'SQL Indexes',
  badge: { text: 'SQL', color: '#30b0c7' },
  group: 'Data',
  summary: 'Why some queries take milliseconds and others minutes, and how to fix the slow ones.',
  updated: 'December 2026',
  sections: [
    { id: 'book-index', title: 'The Index at the Back', summary: 'Race a full scan against an index.', keywords: 'index what is full table scan seq scan b-tree binary search speed', Content: BookIndex },
    { id: 'composite', title: 'The Phone Book Rule', summary: 'Composite indexes and the leftmost prefix.', keywords: 'composite multi-column index leftmost prefix column order', Content: Composite },
    { id: 'explain', title: 'Reading EXPLAIN', summary: 'Ask the database how it will run your query.', keywords: 'explain analyze query plan seq scan index scan index only bitmap', Content: Explain },
    { id: 'tradeoffs', title: 'When to Index', summary: 'Every index speeds reads and slows writes.', keywords: 'when to index tradeoffs write cost selectivity foreign key', Content: Tradeoffs },
    { id: 'recipes', title: 'Recipes', summary: 'Unique, covering, partial and expression indexes.', keywords: 'create index concurrently unique covering include partial expression lower unused pg_stat', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six reasons an index gets ignored.', keywords: 'mistakes function like wildcard column order type cast too many indexes locking', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'A free book and the Postgres docs.', keywords: 'links use the index luke postgres docs', Content: Reading },
  ],
};

export default sqlIndexes;
