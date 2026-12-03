/**
 * Composite indexes as a phone book sorted by last name, then first name, then city.
 * Tick the columns in your WHERE clause and see how much of the index can be used.
 */
import { useState } from 'react';
import { usablePrefix } from './search';

const INDEX = ['last_name', 'first_name', 'city'] as const;

const VERDICT: Record<number, { tone: string; text: string }> = {
  0: { tone: 'c-red', text: 'Can’t use this index: like finding everyone called “Ana” in a book sorted by surname. Full scan.' },
  1: { tone: 'c-orange', text: 'Jumps to the surname, then reads every entry under it.' },
  2: { tone: 'c-green', text: 'Jumps straight to the surname and first name.' },
  3: { tone: 'c-green', text: 'Jumps straight to the exact entry.' },
};

export function PhoneBook() {
  const [where, setWhere] = useState<string[]>(['last_name', 'city']);
  const used = usablePrefix(INDEX, where);
  const verdict = VERDICT[used.length] ?? VERDICT[0]!;

  const toggle = (column: string) =>
    setWhere((w) => (w.includes(column) ? w.filter((c) => c !== column) : [...w, column]));

  return (
    <div className="card phone-book">
      <p className="gate-token">
        <span className="gate-token-label">Index</span> CREATE INDEX ON users ({INDEX.join(', ')})
      </p>
      <div className="index-cols">
        {INDEX.map((column, i) => {
          const isUsed = i < used.length;
          const inWhere = where.includes(column);
          return (
            <label key={column} className={`index-col ${isUsed ? 'used' : inWhere ? 'unused' : ''}`}>
              <input type="checkbox" checked={inWhere} onChange={() => toggle(column)} />
              <span>
                <code>{column}</code>
                <small>{isUsed ? 'uses the index' : inWhere ? 'filtered after' : 'not in WHERE'}</small>
              </span>
            </label>
          );
        })}
      </div>
      <p className="gate-token">
        <span className="gate-token-label">Query</span>
        {where.length === 0 ? 'SELECT * FROM users' : `SELECT * FROM users WHERE ${INDEX.filter((c) => where.includes(c)).map((c) => `${c} = ?`).join(' AND ')}`}
      </p>
      <p className={`outcome ${verdict.tone}`} aria-live="polite" key={used.length}>
        {verdict.text}
      </p>
    </div>
  );
}
