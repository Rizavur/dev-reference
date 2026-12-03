/**
 * Find one name in 32 rows, twice at once: a full table scan reads row after row,
 * while an index jumps straight to the right half, then quarter, and so on.
 */
import { useEffect, useState } from 'react';
import { indexProbes, scanProbes } from './search';

const NAMES = [
  'Abbott', 'Adams', 'Baker', 'Bell', 'Chen', 'Cruz', 'Davis', 'Diaz', 'Ellis', 'Evans', 'Fischer', 'Ford',
  'Garcia', 'Hughes', 'Ito', 'Jones', 'Khan', 'Lopez', 'Muller', 'Nguyen', 'Okafor', 'Patel', 'Quinn', 'Rossi',
  'Silva', 'Tanaka', 'Usman', 'Vargas', 'Walker', 'Xu', 'Yilmaz', 'Zhang',
] as const;

/** Rows are stored in insertion order; the index keeps them sorted. */
const TABLE_ORDER: readonly string[] = [...NAMES].sort((a, b) => (a.length * 7 + a.charCodeAt(1)) % 13 - (b.length * 7 + b.charCodeAt(1)) % 13 || a.localeCompare(b));
const SORTED: readonly string[] = [...NAMES];

const TICK_MS = 140;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Race({ target }: { target: string }) {
  const scan = scanProbes(TABLE_ORDER.indexOf(target));
  const jumps = indexProbes(SORTED, target);
  const total = Math.max(scan.length, jumps.length);
  const [tick, setTick] = useState(() => (reducedMotion() ? total : 0));

  useEffect(() => {
    if (tick >= total) return undefined;
    const timer = setTimeout(() => setTick((t) => t + 1), TICK_MS);
    return () => clearTimeout(timer);
  }, [tick, total]);

  const scanned = scan.slice(0, tick);
  const jumped = jumps.slice(0, tick);
  const scanDone = tick >= scan.length;
  const indexDone = tick >= jumps.length;

  return (
    <div className="compare">
      <div className="race-col">
        <div className="race-head">
          <b>No Index</b>
          <span className={scanDone ? 'c-orange race-count' : 'race-count'}>{scanned.length} rows read</span>
        </div>
        <ol className="rows" aria-label="Table rows in storage order">
          {TABLE_ORDER.map((name, i) => (
            <li key={name} className={`${scanned.includes(i) ? 'read' : ''} ${scanDone && name === target ? 'hit' : ''}`}>
              {name}
            </li>
          ))}
        </ol>
      </div>
      <div className="race-col">
        <div className="race-head">
          <b>With an Index</b>
          <span className={indexDone ? 'c-green race-count' : 'race-count'}>{jumped.length} looks</span>
        </div>
        <ol className="rows sorted" aria-label="Index in sorted order">
          {SORTED.map((name, i) => (
            <li key={name} className={`${jumped.includes(i) ? 'read' : ''} ${indexDone && name === target ? 'hit' : ''}`}>
              {name}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function IndexRace() {
  const [target, setTarget] = useState<string>('Tanaka');
  const [run, setRun] = useState(0);

  function pickRandom() {
    const others = NAMES.filter((n) => n !== target);
    setTarget(others[Math.floor(Math.random() * others.length)] ?? 'Tanaka');
    setRun((r) => r + 1);
  }

  return (
    <div className="card index-race">
      <p className="gate-token">
        <span className="gate-token-label">Query</span> SELECT * FROM users WHERE last_name = '{target}'
      </p>
      <Race key={`${target}-${run}`} target={target} />
      <div className="row">
        <button type="button" className="prominent" onClick={pickRandom}>
          Find Another Name
        </button>
        <button type="button" onClick={() => setRun((r) => r + 1)}>
          Race Again
        </button>
      </div>
    </div>
  );
}
