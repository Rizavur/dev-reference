import { describe, expect, it } from 'vitest';
import { glob, route, type Rule, type TargetGroup } from './routing';

const rules: readonly Rule[] = [
  { priority: 100, label: 'default', matches: () => true, action: { fixed: 404 } },
  { priority: 10, label: 'path /api/*', matches: (r) => glob('/api/*', r.path), action: { forward: 'api' } },
  { priority: 20, label: 'host admin.*', matches: (r) => glob('admin.*', r.host), action: { forward: 'admin' } },
];

const groups: readonly TargetGroup[] = [
  { name: 'api', targets: [{ id: 'api-1', healthy: true }, { id: 'api-2', healthy: false }, { id: 'api-3', healthy: true }] },
  { name: 'admin', targets: [{ id: 'admin-1', healthy: false }] },
];

describe('glob', () => {
  it('matches a trailing wildcard', () => {
    expect(glob('/api/*', '/api/orders')).toBe(true);
    expect(glob('/api/*', '/web')).toBe(false);
  });
  it('treats dots literally', () => {
    expect(glob('admin.*', 'adminXexample')).toBe(false);
  });
});

describe('route', () => {
  it('uses the lowest priority number that matches', () => {
    const out = route({ host: 'admin.acme.sg', path: '/api/x' }, rules, groups, 0);
    expect(out.kind === 'forwarded' && out.group).toBe('api');
  });

  it('skips unhealthy targets', () => {
    const targets = [0, 1, 2, 3].map((turn) => {
      const out = route({ host: 'acme.sg', path: '/api/x' }, rules, groups, turn);
      return out.kind === 'forwarded' ? out.target : null;
    });
    expect(targets).toEqual(['api-1', 'api-3', 'api-1', 'api-3']);
  });

  it('reports a group with no healthy targets', () => {
    expect(route({ host: 'admin.acme.sg', path: '/' }, rules, groups, 0).kind).toBe('no-healthy');
  });

  it('falls through to the default rule', () => {
    const out = route({ host: 'acme.sg', path: '/nope' }, rules, groups, 0);
    expect(out.kind === 'fixed' && out.status).toBe(404);
  });
});
