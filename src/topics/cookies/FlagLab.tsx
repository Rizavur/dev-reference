/**
 * Toggle cookie attributes and see, for each attack or everyday situation,
 * whether the session cookie is protected, plus the Set-Cookie header you'd send.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { ATTACKS, header, outcome, type Flags } from './flags';

const SAME_SITE: readonly SegmentOption<Flags['sameSite']>[] = [
  { value: 'None', label: 'None' },
  { value: 'Lax', label: 'Lax' },
  { value: 'Strict', label: 'Strict' },
];

const SWITCHES: readonly { key: 'httpOnly' | 'secure' | 'maxAge'; label: string; hint: string }[] = [
  { key: 'httpOnly', label: 'HttpOnly', hint: 'Hidden from JavaScript' },
  { key: 'secure', label: 'Secure', hint: 'HTTPS only' },
  { key: 'maxAge', label: 'Max-Age', hint: 'Survives a browser restart' },
];

export function FlagLab() {
  const [flags, setFlags] = useState<Flags>({ httpOnly: false, secure: false, sameSite: 'None', maxAge: false });
  const score = ATTACKS.filter((a) => outcome(a.id, flags).good).length;

  return (
    <div className="card flag-lab">
      <div className="flag-switches">
        {SWITCHES.map((s) => (
          <label className="toggle" key={s.key}>
            <input
              type="checkbox"
              role="switch"
              checked={flags[s.key]}
              onChange={(e) => setFlags((f) => ({ ...f, [s.key]: e.target.checked }))}
            />
            <span>
              <code>{s.label}</code> <small className="muted">{s.hint}</small>
            </span>
          </label>
        ))}
        <SegmentedControl
          label="SameSite"
          options={SAME_SITE}
          value={flags.sameSite}
          onChange={(sameSite) => setFlags((f) => ({ ...f, sameSite }))}
        />
      </div>
      <p className="mono-line set-cookie">Set-Cookie: {header(flags)}</p>
      <ul className="attack-list">
        {ATTACKS.map((attack) => {
          const result = outcome(attack.id, flags);
          return (
            <li key={attack.id} className={result.good ? 'c-green' : 'c-red'}>
              <span className="attack-mark" aria-hidden="true">
                {result.good ? '✓' : '✕'}
              </span>
              <div>
                <b>{attack.name}</b>
                <small>{attack.scenario}</small>
                <p>{result.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="step-text" aria-live="polite">
        {score} of {ATTACKS.length} handled.{' '}
        {score === ATTACKS.length ? 'This is the recommended session cookie.' : 'Try HttpOnly + Secure + SameSite=Lax + Max-Age.'}
      </p>
    </div>
  );
}
