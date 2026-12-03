/** Pick a change and read the plan Terraform would print, with its symbols and summary. */
import { useState } from 'react';
import { SCENARIOS, SYMBOL, summary, type Action } from './plan';

const TONE: Record<Action, string> = {
  create: 'c-green',
  update: 'c-orange',
  replace: 'c-red',
  destroy: 'c-red',
  none: 'c-gray',
};

export function PlanSimulator() {
  const [id, setId] = useState(SCENARIOS[0]?.id ?? '');
  const scenario = SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  if (!scenario) return null;
  const counts = summary(scenario.lines);

  return (
    <div className="card plan-sim">
      <div className="row">
        {SCENARIOS.map((s) => (
          <button type="button" key={s.id} className="small" aria-pressed={s.id === id} onClick={() => setId(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="gate-token">
        <span className="gate-token-label">Change</span> {scenario.change}
      </p>
      <div className="terminal" key={scenario.id}>
        <div className="terminal-bar" aria-hidden="true">
          <span />
          <span />
          <span />
          <code>terraform plan</code>
        </div>
        <pre>
          {scenario.lines.map((line) => (
            <span key={line.address} className={`plan-line ${TONE[line.action]}`}>
              {`  ${SYMBOL[line.action].padStart(3)} ${line.address} ${line.detail}\n`}
            </span>
          ))}
          {`\nPlan: `}
          <span className="c-green plan-count">{counts.add} to add</span>
          {', '}
          <span className="c-orange plan-count">{counts.change} to change</span>
          {', '}
          <span className="c-red plan-count">{counts.destroy} to destroy</span>
          {'.'}
        </pre>
      </div>
      <p className="step-text" aria-live="polite">
        {scenario.lesson}
      </p>
    </div>
  );
}
