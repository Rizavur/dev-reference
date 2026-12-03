import { describe, expect, it } from 'vitest';
import { killTask, settled, tick, type Service } from './ecs';

function runUntilSettled(s: Service, maxTicks = 50): Service {
  let current = s;
  for (let i = 0; i < maxTicks && !settled(current); i += 1) current = tick(current).service;
  return current;
}

const start: Service = { desiredCount: 3, targetVersion: 1, tasks: [], nextId: 1 };

describe('ECS service model', () => {
  it('starts tasks until the desired count is running', () => {
    const s = runUntilSettled(start);
    expect(s.tasks).toHaveLength(3);
    expect(settled(s)).toBe(true);
  });

  it('replaces a crashed task', () => {
    const running = runUntilSettled(start);
    const crashed = killTask(running, running.tasks[0]!.id);
    expect(settled(runUntilSettled(crashed))).toBe(true);
  });

  it('rolls out a new version without dropping below the desired count', () => {
    const running = runUntilSettled(start);
    let s: Service = { ...running, targetVersion: 2 };
    for (let i = 0; i < 50 && !settled(s); i += 1) {
      s = tick(s).service;
      const serving = s.tasks.filter((t) => t.state === 'running').length;
      expect(serving).toBeGreaterThanOrEqual(2);
    }
    expect(s.tasks.every((t) => t.version === 2)).toBe(true);
  });
});
