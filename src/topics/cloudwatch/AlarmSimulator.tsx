/**
 * Tap bars to set each minute's CPU, change M and N, and watch the alarm state follow.
 * Shows why "3 out of 5" ignores one-off spikes but still catches a sustained problem.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { breaches, history, type AlarmConfig, type AlarmState, type Datapoint } from './alarm';

type Preset = 'spike' | 'sustained' | 'flapping' | 'gap';

const PRESETS: Readonly<Record<Preset, readonly Datapoint[]>> = {
  spike: [35, 40, 38, 97, 41, 36, 39, 42, 37, 40],
  sustained: [35, 40, 45, 70, 86, 91, 88, 93, 90, 87],
  flapping: [40, 85, 42, 88, 45, 90, 41, 86, 44, 89],
  gap: [40, 42, null, null, null, null, null, 44, 41, 43],
};

const PRESET_OPTIONS: readonly SegmentOption<Preset>[] = [
  { value: 'spike', label: 'One spike' },
  { value: 'sustained', label: 'Sustained' },
  { value: 'flapping', label: 'Flapping' },
  { value: 'gap', label: 'No data' },
];

type Rule = '1of1' | '3of5' | '5of5';
const RULES: Readonly<Record<Rule, Pick<AlarmConfig, 'datapointsToAlarm' | 'evaluationPeriods'>>> = {
  '1of1': { datapointsToAlarm: 1, evaluationPeriods: 1 },
  '3of5': { datapointsToAlarm: 3, evaluationPeriods: 5 },
  '5of5': { datapointsToAlarm: 5, evaluationPeriods: 5 },
};
const RULE_OPTIONS: readonly SegmentOption<Rule>[] = [
  { value: '1of1', label: '1 of 1' },
  { value: '3of5', label: '3 of 5' },
  { value: '5of5', label: '5 of 5' },
];

const THRESHOLD = 80;
const STATE_COLOUR: Readonly<Record<AlarmState, string>> = { OK: 'c-green', ALARM: 'c-red', INSUFFICIENT_DATA: 'c-gray' };
/** Tapping a bar cycles it through these values. */
const CYCLE: readonly Datapoint[] = [40, 90, null];

export function AlarmSimulator() {
  const [series, setSeries] = useState<readonly Datapoint[]>(PRESETS.spike);
  const [preset, setPreset] = useState<Preset>('spike');
  const [rule, setRule] = useState<Rule>('3of5');
  const config: AlarmConfig = { threshold: THRESHOLD, ...RULES[rule] };
  const states = history(series, config);
  const alarms = states.filter((s, i) => s === 'ALARM' && states[i - 1] !== 'ALARM').length;

  function pick(p: Preset) {
    setPreset(p);
    setSeries(PRESETS[p]);
  }

  function cycle(i: number) {
    setSeries((s) => s.map((v, j) => (j === i ? (CYCLE[(CYCLE.indexOf(v) + 1) % CYCLE.length] ?? 40) : v)));
  }

  return (
    <div className="card alarm-sim">
      <div className="paint-pickers">
        <SegmentedControl label="CPU pattern" options={PRESET_OPTIONS} value={preset} onChange={pick} />
        <SegmentedControl label="Datapoints to alarm" options={RULE_OPTIONS} value={rule} onChange={setRule} />
      </div>
      <div className="chart" role="group" aria-label={`CPU per minute, threshold ${THRESHOLD}%`}>
        <span className="threshold" style={{ bottom: `${THRESHOLD}%` }}>
          <small>{THRESHOLD}%</small>
        </span>
        {series.map((value, i) => (
          <button
            key={i}
            type="button"
            className={`bar ${value === null ? 'missing' : breaches(value, THRESHOLD) ? 'c-red' : 'c-sky'}`}
            style={{ height: `${value ?? 100}%` }}
            aria-label={`Minute ${i + 1}: ${value === null ? 'no data' : `${value}%`}. Tap to change.`}
            onClick={() => cycle(i)}
          />
        ))}
      </div>
      <ol className="state-strip" aria-label="Alarm state after each minute">
        {states.map((state, i) => (
          <li key={i} className={STATE_COLOUR[state]} title={state}>
            {state === 'INSUFFICIENT_DATA' ? '?' : state === 'ALARM' ? '!' : '✓'}
          </li>
        ))}
      </ol>
      <p className="step-text" aria-live="polite">
        {alarms === 0
          ? 'No page sent.'
          : `${alarms} page${alarms > 1 ? 's' : ''} sent${alarms > 1 ? ': the on-call engineer is not happy' : ''}.`}{' '}
        Now: <b>{states[states.length - 1]}</b>
      </p>
      <p className="muted small-print">Tap a bar to cycle it: normal → high → no data.</p>
    </div>
  );
}
