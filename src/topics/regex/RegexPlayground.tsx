/**
 * Type a pattern, see every match highlighted live, and read the pattern back in plain English.
 */
import { useId, useState } from 'react';
import { explain, findMatches } from './explain';

const SAMPLE = `Order #A-1042 placed 2026-12-03 by ana@example.com (paid).
Order #B-0077 placed 2026-11-28 by ken.ito+shop@mail.co.jp (refunded).
Theme colours: #0a84ff and #ff375f. Call 555-0142.
HTML: <b>bold</b> and <i>italic</i>`;

const PRESETS = [
  { label: 'Dates', pattern: '\\d{4}-\\d{2}-\\d{2}' },
  { label: 'Emails', pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.]+' },
  { label: 'Hex Colours', pattern: '#[0-9a-fA-F]{6}\\b' },
  { label: 'Named Groups', pattern: '(?<year>\\d{4})-(?<month>\\d{2})' },
  { label: 'Greedy', pattern: '<.+>' },
  { label: 'Lazy', pattern: '<.+?>' },
] as const;

const FLAGS = [
  { flag: 'i', label: 'Ignore case' },
  { flag: 'm', label: '^ $ per line' },
] as const;

/** Splits the text into plain and highlighted runs. */
function highlight(text: string, matches: { start: number; end: number }[]) {
  const parts: { text: string; hit: boolean; key: number }[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start > cursor) parts.push({ text: text.slice(cursor, m.start), hit: false, key: cursor });
    parts.push({ text: text.slice(m.start, m.end), hit: true, key: m.start });
    cursor = m.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false, key: cursor });
  return parts;
}

export function RegexPlayground() {
  const id = useId();
  const [pattern, setPattern] = useState<string>(PRESETS[0].pattern);
  const [flags, setFlags] = useState('');
  const [text, setText] = useState(SAMPLE);

  const { matches, error } = findMatches(pattern, flags, text);
  const pieces = error ? [] : explain(pattern);
  const groupNames = Object.keys(matches[0]?.groups ?? {});

  const toggleFlag = (flag: string) => setFlags((f) => (f.includes(flag) ? f.replace(flag, '') : f + flag));

  return (
    <div className="card regex">
      <div className="row">
        {PRESETS.map((preset) => (
          <button
            type="button"
            key={preset.label}
            className="small"
            aria-pressed={pattern === preset.pattern}
            onClick={() => setPattern(preset.pattern)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor={`${id}-pattern`}>Pattern</label>
        <div className="pattern-field">
          <span aria-hidden="true">/</span>
          <input
            id={`${id}-pattern`}
            value={pattern}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            aria-invalid={error !== null}
            onChange={(e) => setPattern(e.target.value)}
          />
          <span aria-hidden="true">/g{flags}</span>
        </div>
        {error && <p className="error">{error}</p>}
      </div>

      <div className="row">
        {FLAGS.map(({ flag, label }) => (
          <label className="toggle" key={flag}>
            <input type="checkbox" role="switch" checked={flags.includes(flag)} onChange={() => toggleFlag(flag)} />
            <span>
              <code>{flag}</code> {label}
            </span>
          </label>
        ))}
      </div>

      <div>
        <span className="field-label" aria-live="polite">
          {error ? 'Fix the pattern to see matches' : `${matches.length} match${matches.length === 1 ? '' : 'es'}`}
        </span>
        <pre className="match-view" aria-hidden="true">
          {highlight(text, matches).map((part) =>
            part.hit ? (
              <mark key={part.key}>{part.text}</mark>
            ) : (
              <span key={part.key}>{part.text}</span>
            ),
          )}
        </pre>
        <label htmlFor={`${id}-text`}>Edit the test text</label>
        <textarea id={`${id}-text`} rows={4} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      {groupNames.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Match</th>
                {groupNames.map((name) => (
                  <th scope="col" key={name}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 5).map((m) => (
                <tr key={m.start}>
                  <td>{m.text}</td>
                  {groupNames.map((name) => (
                    <td key={name}>{m.groups[name] ?? ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pieces.length > 0 && (
        <div>
          <span className="field-label">In plain English</span>
          <ol className="pieces">
            {pieces.map((piece, i) => (
              <li key={`${i}-${piece.token}`}>
                <code>{piece.token}</code>
                <span>{piece.meaning}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
