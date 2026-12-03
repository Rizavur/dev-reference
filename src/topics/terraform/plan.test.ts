import { describe, expect, it } from 'vitest';
import { SCENARIOS, summary } from './plan';

describe('plan summary', () => {
  it('counts a replacement as one add and one destroy', () => {
    expect(summary([{ action: 'replace', address: 'a', detail: '' }])).toEqual({ add: 1, change: 0, destroy: 1 });
  });

  it('gives every scenario at least one line', () => {
    for (const scenario of SCENARIOS) expect(scenario.lines.length).toBeGreaterThan(0);
  });

  it('shows a rename as a destroy plus a create', () => {
    const rename = SCENARIOS.find((s) => s.id === 'rename');
    expect(rename && summary(rename.lines)).toEqual({ add: 1, change: 0, destroy: 1 });
  });
});
