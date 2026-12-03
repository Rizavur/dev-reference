/**
 * A simplified model of AWS IAM policy evaluation within one account, following the order
 * in the AWS docs: explicit deny → SCPs → resource-based policy → identity-based policy → permissions boundary.
 * (Session policies, cross-account rules and resource control policies are left out.)
 */

export interface Policies {
  /** Any applicable policy has a matching Deny statement. */
  explicitDeny: boolean;
  /** The organisation's SCPs allow the action. */
  scpAllows: boolean;
  /** A resource-based policy (such as a bucket policy) allows this principal. */
  resourceAllows: boolean;
  /** The user's or role's own policies allow the action. */
  identityAllows: boolean;
  /** A permissions boundary is attached to the user or role. */
  hasBoundary: boolean;
  /** The boundary allows the action. */
  boundaryAllows: boolean;
}

export const STAGES = ['Explicit Deny', 'SCPs', 'Resource Policy', 'Identity Policy', 'Permissions Boundary'] as const;

export interface Decision {
  allowed: boolean;
  /** Index into STAGES where the answer was decided. */
  decidedAt: number;
  reason: string;
}

export function evaluate(p: Policies): Decision {
  if (p.explicitDeny) return { allowed: false, decidedAt: 0, reason: 'An explicit Deny always wins, whatever else allows it.' };
  if (!p.scpAllows) return { allowed: false, decidedAt: 1, reason: 'The organisation’s SCPs don’t allow it, so nothing in the account can.' };
  if (p.resourceAllows) return { allowed: true, decidedAt: 2, reason: 'The resource’s own policy allows this principal (same account).' };
  if (!p.identityAllows) return { allowed: false, decidedAt: 3, reason: 'Nothing allows it: the default is an implicit deny.' };
  if (p.hasBoundary && !p.boundaryAllows) {
    return { allowed: false, decidedAt: 4, reason: 'The permissions boundary caps what identity policies can grant, and it doesn’t include this action.' };
  }
  return { allowed: true, decidedAt: p.hasBoundary ? 4 : 3, reason: 'The identity policy allows it, and nothing caps it.' };
}
