/**
 * Tick the changes you plan to make to an API; see which ones break existing clients.
 */
import { useState } from 'react';

interface Change {
  id: string;
  label: string;
  breaking: boolean;
  why: string;
}

export const CHANGES: readonly Change[] = [
  { id: 'add-endpoint', label: 'Add a new endpoint', breaking: false, why: 'Old clients never call it.' },
  { id: 'add-optional-param', label: 'Add an optional query parameter', breaking: false, why: 'Old clients just don’t send it.' },
  { id: 'add-response-field', label: 'Add a field to a response', breaking: false, why: 'Well-behaved clients ignore fields they don’t know.' },
  { id: 'relax-required', label: 'Make a required request field optional', breaking: false, why: 'Old clients still send it; that’s fine.' },
  { id: 'add-required-field', label: 'Add a required request field', breaking: true, why: 'Old clients don’t send it, so their requests start failing.' },
  { id: 'remove-response-field', label: 'Remove a field from a response', breaking: true, why: 'Clients reading it get undefined.' },
  { id: 'rename-field', label: 'Rename a field', breaking: true, why: 'It’s a remove plus an add: both sides break.' },
  { id: 'change-type', label: 'Change a field’s type (string → number)', breaking: true, why: 'Parsing and validation break on both sides.' },
  { id: 'tighten-validation', label: 'Tighten validation (maxLength 200 → 50)', breaking: true, why: 'Requests that used to work now get 400s.' },
  { id: 'add-enum-value', label: 'Add a value to a response enum', breaking: true, why: 'Clients with exhaustive switches or strict generated types can crash. Treat as breaking unless clients handle unknowns.' },
  { id: 'change-status', label: 'Change a success status (200 → 201)', breaking: true, why: 'Clients checking status === 200 break.' },
  { id: 'remove-endpoint', label: 'Remove an endpoint', breaking: true, why: 'Deprecate first (Deprecation and Sunset headers), remove after clients move.' },
];

export function BreakingChecker() {
  const [picked, setPicked] = useState<string[]>(['add-response-field', 'rename-field']);
  const chosen = CHANGES.filter((c) => picked.includes(c.id));
  const breaking = chosen.filter((c) => c.breaking);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="card breaking">
      <span className="field-label">I’m planning to…</span>
      <ul className="change-list">
        {CHANGES.map((change) => {
          const on = picked.includes(change.id);
          return (
            <li key={change.id} className={on ? (change.breaking ? 'c-red on' : 'c-green on') : undefined}>
              <label>
                <input type="checkbox" checked={on} onChange={() => toggle(change.id)} />
                <span>
                  {change.label}
                  {on && <small>{change.breaking ? `Breaking: ${change.why}` : `Safe: ${change.why}`}</small>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className={`outcome ${chosen.length === 0 ? 'c-gray' : breaking.length ? 'c-red' : 'c-green'}`} aria-live="polite" key={breaking.length}>
        {chosen.length === 0
          ? 'Tick the changes you plan to make.'
          : breaking.length
            ? `${breaking.length} breaking change${breaking.length === 1 ? '' : 's'}: release a new version (v2) or keep the old shape alongside, deprecate, and give clients time.`
            : 'All additive: ship it as a minor version.'}
      </p>
    </div>
  );
}
