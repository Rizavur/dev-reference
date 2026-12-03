/**
 * A tick-off checklist with progress. Ticks are remembered in this browser only
 * (localStorage), so you can come back to a migration over several days.
 */
import { useEffect, useState, type ReactNode } from 'react';

export interface ChecklistItem {
  id: string;
  label: ReactNode;
  /** One line on why it matters or how to do it. */
  detail?: ReactNode;
}

interface ChecklistProps {
  /** Unique key for remembering ticks, such as "singpass-fapi". */
  storageKey: string;
  items: readonly ChecklistItem[];
}

function loadTicks(key: string): string[] {
  try {
    const raw = localStorage.getItem(`checklist:${key}`);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function Checklist({ storageKey, items }: ChecklistProps) {
  const [ticked, setTicked] = useState<string[]>(() => loadTicks(storageKey));

  useEffect(() => {
    try {
      localStorage.setItem(`checklist:${storageKey}`, JSON.stringify(ticked));
    } catch {
      // Storage unavailable (private mode, sandbox): ticks just won't persist.
    }
  }, [storageKey, ticked]);

  const done = items.filter((item) => ticked.includes(item.id)).length;
  const toggle = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <div className="card checklist">
      <div className="row between">
        <span className="field-label">
          {done} of {items.length} done
        </span>
        {done > 0 && (
          <button type="button" className="ghost small" onClick={() => setTicked([])}>
            Clear
          </button>
        )}
      </div>
      <div className="meter c-green" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label="Checklist progress">
        <span style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul className="check-items">
        {items.map((item) => {
          const isDone = ticked.includes(item.id);
          return (
            <li key={item.id} className={isDone ? 'done' : undefined}>
              <label>
                <input type="checkbox" checked={isDone} onChange={() => toggle(item.id)} />
                <span>
                  <span className="check-label">{item.label}</span>
                  {item.detail && <small>{item.detail}</small>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
