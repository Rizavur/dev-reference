/**
 * An ECS service keeping N tasks running: kill one and it's replaced; deploy a new version
 * and it rolls tasks over one at a time; change the desired count and it scales.
 */
import { useEffect, useState } from 'react';
import { killTask, settled, tick, type Service } from './ecs';

const TICK_MS = 900;
const INITIAL: Service = {
  desiredCount: 3,
  targetVersion: 1,
  tasks: [1, 2, 3].map((id) => ({ id, version: 1, state: 'running' as const })),
  nextId: 4,
};

export function EcsServiceDemo() {
  const [service, setService] = useState<Service>(INITIAL);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const busy = !settled(service);

  // The scheduler loop runs while the service is moving toward its target.
  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => {
      const next = tick(service);
      setService(next.service);
      const event = next.event;
      if (event) setLog((l) => [{ id: Date.now(), text: event }, ...l].slice(0, 4));
    }, TICK_MS);
    return () => clearTimeout(timer);
  }, [service, busy]);

  function crash() {
    const victim = service.tasks.find((t) => t.state === 'running');
    if (!victim) return;
    setService(killTask(service, victim.id));
    setLog((l) => [{ id: Date.now(), text: `Task ${victim.id} crashed` }, ...l].slice(0, 4));
  }

  const setDesired = (n: number) => setService((s) => ({ ...s, desiredCount: Math.min(6, Math.max(1, n)) }));

  return (
    <div className="card ecs-demo">
      <div className="ecs-head">
        <span className="tile-kicker">Service · orders-api</span>
        <span className={`tag ${busy ? 'c-orange' : 'c-green'}`}>{busy ? 'Updating…' : 'Steady state'}</span>
      </div>
      <p className="muted small-print">
        Desired: {service.desiredCount} tasks of task definition revision v{service.targetVersion}
      </p>
      <ul className="tasks" aria-label="Running tasks">
        {service.tasks.map((task) => (
          <li key={task.id} className={`task ${task.state} ${task.version === service.targetVersion ? 'c-green' : 'c-sky'}`}>
            <b>v{task.version}</b>
            <small>{task.state}</small>
          </li>
        ))}
      </ul>
      <div className="row">
        <button type="button" onClick={crash}>
          Crash a Task
        </button>
        <button type="button" className="prominent" onClick={() => setService((s) => ({ ...s, targetVersion: s.targetVersion + 1 }))}>
          Deploy v{service.targetVersion + 1}
        </button>
        <button type="button" aria-label="Scale down" onClick={() => setDesired(service.desiredCount - 1)}>
          − Task
        </button>
        <button type="button" aria-label="Scale up" onClick={() => setDesired(service.desiredCount + 1)}>
          + Task
        </button>
      </div>
      <ul className="event-log" aria-live="polite">
        {log.length === 0 && <li className="hint">Crash a task, deploy a new version, or change the count.</li>}
        {log.map((entry) => (
          <li key={entry.id} className="c-gray">
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
