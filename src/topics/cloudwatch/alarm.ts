/**
 * CloudWatch alarm evaluation: an alarm goes to ALARM when at least M of the last N
 * periods ("datapoints to alarm" out of "evaluation periods") breach the threshold.
 */

export type AlarmState = 'OK' | 'ALARM' | 'INSUFFICIENT_DATA';

export interface AlarmConfig {
  threshold: number;
  /** N: how many recent periods to look at. */
  evaluationPeriods: number;
  /** M: how many of those must breach. */
  datapointsToAlarm: number;
}

/** A period's value, or null when no data arrived for it. */
export type Datapoint = number | null;

export const breaches = (value: Datapoint, threshold: number): boolean => value !== null && value > threshold;

/**
 * State after the latest datapoint, looking at the last N periods.
 * Missing data is treated as "missing" (CloudWatch's default): it neither breaches nor counts as OK,
 * and only a window with no data at all is INSUFFICIENT_DATA.
 */
export function evaluate(series: readonly Datapoint[], config: AlarmConfig): AlarmState {
  const window = series.slice(-config.evaluationPeriods);
  const present = window.filter((v) => v !== null);
  if (present.length === 0) return 'INSUFFICIENT_DATA';
  const breaching = window.filter((v) => breaches(v, config.threshold)).length;
  return breaching >= config.datapointsToAlarm ? 'ALARM' : 'OK';
}

/** State after each datapoint, for drawing the timeline. */
export const history = (series: readonly Datapoint[], config: AlarmConfig): AlarmState[] =>
  series.map((_, i) => evaluate(series.slice(0, i + 1), config));
