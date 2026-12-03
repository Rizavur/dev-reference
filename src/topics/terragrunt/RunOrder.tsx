/**
 * How `terragrunt run --all` orders units: dependencies first on apply, reversed on destroy,
 * with independent units running in parallel within a wave.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Command = 'apply' | 'destroy';

const OPTIONS: readonly SegmentOption<Command>[] = [
  { value: 'apply', label: 'run --all apply' },
  { value: 'destroy', label: 'run --all destroy' },
];

/** Units grouped into waves by their dependencies (apply order). */
const WAVES: readonly { units: readonly string[]; needs: string }[] = [
  { units: ['vpc'], needs: 'nothing' },
  { units: ['database', 'redis'], needs: 'vpc' },
  { units: ['orders-api'], needs: 'database, redis' },
  { units: ['dns'], needs: 'orders-api' },
];

export function RunOrder() {
  const [command, setCommand] = useState<Command>('apply');
  const waves = command === 'apply' ? WAVES : [...WAVES].reverse();

  return (
    <div className="card run-order">
      <SegmentedControl label="Command" options={OPTIONS} value={command} onChange={setCommand} />
      <ol className="waves" key={command}>
        {waves.map((wave, i) => (
          <li key={wave.units.join()} className="wave" style={{ animationDelay: `${i * 220}ms` }}>
            <span className="wave-no">Wave {i + 1}</span>
            <div className="wave-units">
              {wave.units.map((unit) => (
                <code key={unit} className="unit-chip">
                  {unit}
                </code>
              ))}
            </div>
            <small>{command === 'apply' ? `needs: ${wave.needs}` : 'removed before what it depends on'}</small>
          </li>
        ))}
      </ol>
      <p className="step-text" aria-live="polite">
        {command === 'apply'
          ? 'Dependencies first. database and redis run in parallel because neither needs the other.'
          : 'Exactly reversed: you can’t delete the VPC while the database still lives in it.'}
      </p>
    </div>
  );
}
