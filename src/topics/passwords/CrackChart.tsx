/**
 * How long a random password survives an offline attack, for each hashing algorithm.
 * Bars use a log scale: each step is ten times longer.
 */
import { useId, useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { ALGORITHMS, CHARSETS, averageSeconds, humanDuration, type Algorithm, type Charset } from './crack';

const CHARSET_OPTIONS: readonly SegmentOption<Charset>[] = (Object.keys(CHARSETS) as Charset[]).map((c) => ({
  value: c,
  label: CHARSETS[c].label,
}));

/** Bars span 1 second (10^0) to 10^18 seconds. */
const MAX_LOG = 18;

export function CrackChart() {
  const id = useId();
  const [length, setLength] = useState(8);
  const [charset, setCharset] = useState<Charset>('alnum');

  return (
    <div className="card crack-chart">
      <div>
        <label htmlFor={id}>
          Length: <b>{length}</b> characters
        </label>
        <input id={id} type="range" min={4} max={16} step={1} value={length} onChange={(e) => setLength(Number(e.target.value))} />
      </div>
      <SegmentedControl label="Characters used" options={CHARSET_OPTIONS} value={charset} onChange={setCharset} />

      <ul className="bars">
        {(Object.keys(ALGORITHMS) as Algorithm[]).map((algorithm) => {
          const seconds = averageSeconds(length, charset, algorithm);
          const width = Math.max(2, Math.min(100, (Math.log10(Math.max(seconds, 1)) / MAX_LOG) * 100));
          const tone = seconds < 86_400 * 30 ? 'c-red' : seconds < 3.15e7 * 100 ? 'c-orange' : 'c-green';
          return (
            <li key={algorithm} className={tone}>
              <div className="bar-head">
                <b>{ALGORITHMS[algorithm].label}</b>
                <span>{humanDuration(seconds)}</span>
              </div>
              <div className="bar-track">
                <span className="bar-fill" style={{ width: `${width}%` }} />
              </div>
              <small>{ALGORITHMS[algorithm].note}</small>
            </li>
          );
        })}
      </ul>
      <p className="muted small-print">
        Average time for one high-end GPU against a truly random password. Real passwords like “Summer2026!” fall to
        dictionary attacks much faster.
      </p>
    </div>
  );
}
