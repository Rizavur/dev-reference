import { describe, expect, it } from 'vitest';
import { evaluate, type Policies } from './iam';

const base: Policies = {
  explicitDeny: false,
  scpAllows: true,
  resourceAllows: false,
  identityAllows: true,
  hasBoundary: false,
  boundaryAllows: false,
};

describe('IAM evaluation', () => {
  it('allows when the identity policy allows and nothing denies', () => {
    expect(evaluate(base)).toMatchObject({ allowed: true });
  });

  it('lets an explicit deny win over any allow', () => {
    expect(evaluate({ ...base, explicitDeny: true, resourceAllows: true })).toMatchObject({ allowed: false, decidedAt: 0 });
  });

  it('denies by default when nothing allows', () => {
    expect(evaluate({ ...base, identityAllows: false })).toMatchObject({ allowed: false, decidedAt: 3 });
  });

  it('caps identity permissions with a boundary', () => {
    expect(evaluate({ ...base, hasBoundary: true, boundaryAllows: false })).toMatchObject({ allowed: false, decidedAt: 4 });
  });

  it('blocks everything the SCPs don’t allow', () => {
    expect(evaluate({ ...base, scpAllows: false, resourceAllows: true })).toMatchObject({ allowed: false, decidedAt: 1 });
  });
});
