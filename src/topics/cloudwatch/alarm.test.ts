import { describe, expect, it } from 'vitest';
import { evaluate, history } from './alarm';

const config = { threshold: 80, evaluationPeriods: 5, datapointsToAlarm: 3 };

describe('evaluate', () => {
  it('stays OK on a single spike', () => {
    expect(evaluate([40, 95, 40, 40, 40], config)).toBe('OK');
  });

  it('alarms on 3 breaches out of 5, even if not consecutive', () => {
    expect(evaluate([95, 40, 90, 40, 85], config)).toBe('ALARM');
  });

  it('only looks at the last N periods', () => {
    expect(evaluate([95, 95, 95, 40, 40, 40, 40, 40], config)).toBe('OK');
  });

  it('is INSUFFICIENT_DATA with no data in the window', () => {
    expect(evaluate([95, null, null, null, null, null], config)).toBe('INSUFFICIENT_DATA');
  });

  it('treats the threshold itself as not breaching (GreaterThanThreshold)', () => {
    expect(evaluate([80, 80, 80], config)).toBe('OK');
  });
});

describe('history', () => {
  it('flips to ALARM on the third breach', () => {
    expect(history([90, 90, 90], config)).toEqual(['OK', 'OK', 'ALARM']);
  });
});
