/**
 * The N+1 problem, visibly: loading users and their posts in a loop sends one query per user,
 * while include batches them into two.
 */
import { useId, useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Mode = 'loop' | 'include';

const OPTIONS: readonly SegmentOption<Mode>[] = [
  { value: 'loop', label: 'Loop (N+1)' },
  { value: 'include', label: 'include' },
];

const CODE: Record<Mode, string> = {
  loop: `const users = await prisma.user.findMany();
for (const user of users) {
  user.posts = await prisma.post.findMany({ where: { authorId: user.id } });
}`,
  include: `const users = await prisma.user.findMany({
  include: { posts: true },
});`,
};

/** Milliseconds per round trip to the database, a typical figure within one cloud region. */
const ROUND_TRIP_MS = 4;
const MAX_SHOWN = 12;

function queriesFor(mode: Mode, users: number): string[] {
  if (mode === 'include') {
    return ['SELECT * FROM "User"', `SELECT * FROM "Post" WHERE "authorId" IN ($1 … $${users})`];
  }
  return ['SELECT * FROM "User"', ...Array.from({ length: users }, (_, i) => `SELECT * FROM "Post" WHERE "authorId" = $1  -- user ${i + 1}`)];
}

export function NPlusOne() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('loop');
  const [users, setUsers] = useState(20);
  const queries = queriesFor(mode, users);
  const hidden = Math.max(0, queries.length - MAX_SHOWN);

  return (
    <div className="card n-plus-one">
      <SegmentedControl label="Loading strategy" options={OPTIONS} value={mode} onChange={setMode} />
      <div>
        <label htmlFor={id}>
          Users on the page: <b>{users}</b>
        </label>
        <input id={id} type="range" min={3} max={200} step={1} value={users} onChange={(e) => setUsers(Number(e.target.value))} />
      </div>
      <pre className="match-view">{CODE[mode]}</pre>

      <ol className="query-log" key={`${mode}-${users}`}>
        {queries.slice(0, MAX_SHOWN).map((q, i) => (
          <li key={i} style={{ animationDelay: `${Math.min(i, MAX_SHOWN) * 70}ms` }}>
            <code>{q}</code>
          </li>
        ))}
        {hidden > 0 && <li className="more">… and {hidden} more queries</li>}
      </ol>

      <p className={`outcome ${mode === 'loop' ? 'c-red' : 'c-green'}`} aria-live="polite">
        {queries.length} round trips to the database · about {queries.length * ROUND_TRIP_MS} ms of waiting at {ROUND_TRIP_MS} ms each
      </p>
    </div>
  );
}
