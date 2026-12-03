/**
 * A tiny ECS service scheduler: each tick moves the running tasks one step toward
 * "desiredCount tasks of the target version", the way an ECS service does.
 */

export type TaskState = 'starting' | 'running' | 'stopping';

export interface Task {
  id: number;
  version: number;
  state: TaskState;
}

export interface Service {
  desiredCount: number;
  /** The task definition revision the service should run. */
  targetVersion: number;
  tasks: readonly Task[];
  nextId: number;
}

export interface Tick {
  service: Service;
  /** What happened this tick, for the event log; null if nothing. */
  event: string | null;
}

const live = (t: Task) => t.state !== 'stopping';

export function tick(s: Service): Tick {
  // 1. Tasks that were stopping are gone now.
  let tasks = s.tasks.filter(live);

  // 2. Tasks that were starting pass their health check.
  if (tasks.some((t) => t.state === 'starting')) {
    tasks = tasks.map((t) => (t.state === 'starting' ? { ...t, state: 'running' } : t));
    return { service: { ...s, tasks }, event: 'New task passed its health check' };
  }

  const current = tasks.filter((t) => t.version === s.targetVersion);
  const old = tasks.filter((t) => t.version !== s.targetVersion);

  // 3. Too few tasks of the target version: start one (allowing one extra during a deployment).
  if (current.length < s.desiredCount && tasks.length <= s.desiredCount) {
    const task: Task = { id: s.nextId, version: s.targetVersion, state: 'starting' };
    return {
      service: { ...s, tasks: [...tasks, task], nextId: s.nextId + 1 },
      event: old.length ? `Started a v${s.targetVersion} task (rolling deployment)` : 'Started a task to reach the desired count',
    };
  }

  // 4. Too many tasks: stop an old one first, otherwise the newest.
  if (tasks.length > s.desiredCount) {
    const victim = old[0] ?? tasks[tasks.length - 1];
    if (victim) {
      return {
        service: { ...s, tasks: tasks.map((t) => (t.id === victim.id ? { ...t, state: 'stopping' } : t)) },
        event: victim.version !== s.targetVersion ? `Stopped an old v${victim.version} task` : 'Stopped a task to reach the desired count',
      };
    }
  }

  return { service: { ...s, tasks }, event: null };
}

/** Simulate a task crashing. */
export const killTask = (s: Service, id: number): Service => ({
  ...s,
  tasks: s.tasks.map((t) => (t.id === id ? { ...t, state: 'stopping' } : t)),
});

export const settled = (s: Service): boolean =>
  s.tasks.length === s.desiredCount && s.tasks.every((t) => t.state === 'running' && t.version === s.targetVersion);
