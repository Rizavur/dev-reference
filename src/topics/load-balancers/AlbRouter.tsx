/**
 * An ALB listener in action: send requests, watch which rule matches and which healthy
 * target gets them; tap a target to fail its health check.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { glob, route, type Outcome, type Request, type Rule, type TargetGroup } from './routing';

type RequestId = 'api' | 'web' | 'admin' | 'unknown';

const REQUESTS: Readonly<Record<RequestId, Request>> = {
  api: { host: 'shop.acme.sg', path: '/api/orders' },
  web: { host: 'shop.acme.sg', path: '/checkout' },
  admin: { host: 'admin.acme.sg', path: '/users' },
  unknown: { host: 'evil.example', path: '/' },
};

const OPTIONS: readonly SegmentOption<RequestId>[] = [
  { value: 'api', label: '/api/orders' },
  { value: 'web', label: '/checkout' },
  { value: 'admin', label: 'admin.' },
  { value: 'unknown', label: 'other host' },
];

const RULES: readonly Rule[] = [
  { priority: 10, label: 'host is admin.acme.sg', matches: (r) => r.host === 'admin.acme.sg', action: { forward: 'admin' } },
  { priority: 20, label: 'path is /api/*', matches: (r) => glob('/api/*', r.path), action: { forward: 'api' } },
  { priority: 30, label: 'host is shop.acme.sg', matches: (r) => r.host === 'shop.acme.sg', action: { forward: 'web' } },
  { priority: 99999, label: 'default', matches: () => true, action: { fixed: 404 } },
];

const INITIAL_GROUPS: readonly TargetGroup[] = [
  { name: 'api', targets: [{ id: 'api-a', healthy: true }, { id: 'api-b', healthy: true }] },
  { name: 'web', targets: [{ id: 'web-a', healthy: true }, { id: 'web-b', healthy: true }] },
  { name: 'admin', targets: [{ id: 'admin-a', healthy: true }] },
];

function describe(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'forwarded':
      return `Rule ${outcome.rule.priority} matched → target group “${outcome.group}” → ${outcome.target}`;
    case 'fixed':
      return `Only the default rule matched → fixed ${outcome.status} response, no target involved`;
    case 'no-healthy':
      return `Rule ${outcome.rule.priority} matched, but “${outcome.group}” has no healthy targets. A real ALB then “fails open” and tries them all; expect 502/503s.`;
  }
}

export function AlbRouter() {
  const [requestId, setRequestId] = useState<RequestId>('api');
  const [groups, setGroups] = useState(INITIAL_GROUPS);
  const [turn, setTurn] = useState(0);
  const outcome = route(REQUESTS[requestId], RULES, groups, turn);
  const request = REQUESTS[requestId];

  const toggle = (id: string) =>
    setGroups((gs) => gs.map((g) => ({ ...g, targets: g.targets.map((t) => (t.id === id ? { ...t, healthy: !t.healthy } : t)) })));

  return (
    <div className="card alb">
      <SegmentedControl label="Request" options={OPTIONS} value={requestId} onChange={setRequestId} />
      <p className="mono-line">
        GET https://{request.host}
        {request.path}
      </p>
      <ol className="alb-rules" aria-label="Listener rules on :443">
        {RULES.map((rule) => {
          const hit = outcome.rule === rule;
          return (
            <li key={rule.priority} className={hit ? 'hit' : undefined}>
              <span className="rule-pri">{rule.priority === 99999 ? 'last' : rule.priority}</span>
              <span>{rule.label}</span>
              <span className="muted">→ {'forward' in rule.action ? rule.action.forward : rule.action.fixed}</span>
            </li>
          );
        })}
      </ol>
      <div className="alb-groups">
        {groups.map((group) => (
          <div key={group.name} className={`alb-group${'group' in outcome && outcome.group === group.name ? ' hit' : ''}`}>
            <span className="tile-kicker">{group.name}</span>
            {group.targets.map((target) => (
              <button
                key={target.id}
                type="button"
                className={`target ${target.healthy ? 'c-green' : 'c-red'}${outcome.kind === 'forwarded' && outcome.target === target.id ? ' chosen' : ''}`}
                aria-pressed={!target.healthy}
                onClick={() => toggle(target.id)}
              >
                {target.id}
                <small>{target.healthy ? 'healthy' : 'unhealthy'}</small>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="row between">
        <p className="step-text" aria-live="polite">
          {describe(outcome)}
        </p>
        <button type="button" className="prominent" onClick={() => setTurn((t) => t + 1)}>
          Send Again
        </button>
      </div>
      <p className="muted small-print">Tap a target to fail its health check. Send again to see round-robin.</p>
    </div>
  );
}
