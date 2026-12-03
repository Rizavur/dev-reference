/**
 * How an Application Load Balancer picks a target: listener rules in priority order
 * choose a target group, then a healthy target in that group takes the request.
 */

export interface Target {
  id: string;
  healthy: boolean;
}

export interface TargetGroup {
  name: string;
  targets: readonly Target[];
}

export interface Rule {
  priority: number;
  /** Human-readable condition, such as "path is /api/*". */
  label: string;
  matches: (req: Request) => boolean;
  /** Target group name, or a fixed response. */
  action: { forward: string } | { fixed: number };
}

export interface Request {
  host: string;
  path: string;
}

export type Outcome =
  | { kind: 'forwarded'; rule: Rule; group: string; target: string }
  | { kind: 'fixed'; rule: Rule; status: number }
  | { kind: 'no-healthy'; rule: Rule; group: string };

/** Glob with a single trailing or leading `*`, as ALB path and host conditions allow. */
export function glob(pattern: string, value: string): boolean {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`).test(value);
}

/**
 * Route one request. `turn` stands in for round-robin: the nth request goes to the
 * nth healthy target. A group with no healthy targets fails open in real ALBs (it routes to all);
 * here we surface it as its own outcome so the demo can explain it.
 */
export function route(req: Request, rules: readonly Rule[], groups: readonly TargetGroup[], turn: number): Outcome {
  const sorted = [...rules].sort((a, b) => a.priority - b.priority);
  const rule = sorted.find((r) => r.matches(req));
  if (!rule) throw new Error('A listener always has a default rule');
  if ('fixed' in rule.action) return { kind: 'fixed', rule, status: rule.action.fixed };

  const groupName = rule.action.forward;
  const group = groups.find((g) => g.name === groupName);
  const healthy = group?.targets.filter((t) => t.healthy) ?? [];
  const target = healthy[turn % Math.max(healthy.length, 1)];
  if (!target) return { kind: 'no-healthy', rule, group: groupName };
  return { kind: 'forwarded', rule, group: groupName, target: target.id };
}
