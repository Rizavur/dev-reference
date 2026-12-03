/**
 * Toggle policy statements and watch how AWS decides whether a request is allowed.
 */
import { useState } from 'react';
import { STAGES, evaluate, type Policies } from './iam';

const TOGGLES: readonly { key: keyof Policies; label: string; hint: string }[] = [
  { key: 'identityAllows', label: 'Role policy allows s3:GetObject', hint: 'The policy attached to the role' },
  { key: 'resourceAllows', label: 'Bucket policy allows this role', hint: 'A resource-based policy' },
  { key: 'hasBoundary', label: 'Role has a permissions boundary', hint: 'A ceiling on what the role can ever get' },
  { key: 'boundaryAllows', label: 'Boundary includes s3:GetObject', hint: 'Only matters if there’s a boundary' },
  { key: 'scpAllows', label: 'Organisation SCPs allow S3', hint: 'Guardrails set for the whole account' },
  { key: 'explicitDeny', label: 'Some policy explicitly denies it', hint: 'For example: deny unless from the VPC' },
];

export function IamEvaluator() {
  const [policies, setPolicies] = useState<Policies>({
    explicitDeny: false,
    scpAllows: true,
    resourceAllows: false,
    identityAllows: true,
    hasBoundary: true,
    boundaryAllows: false,
  });
  const decision = evaluate(policies);
  const set = (key: keyof Policies, value: boolean) => setPolicies((p) => ({ ...p, [key]: value }));

  return (
    <div className="card iam">
      <p className="gate-token">
        <span className="gate-token-label">Request</span> role/orders-api → s3:GetObject on invoices-bucket
      </p>
      <div className="iam-toggles">
        {TOGGLES.map((t) => (
          <label className="toggle" key={t.key}>
            <input type="checkbox" role="switch" checked={policies[t.key]} onChange={(e) => set(t.key, e.target.checked)} />
            <span>
              {t.label}
              <small className="toggle-hint">{t.hint}</small>
            </span>
          </label>
        ))}
      </div>

      <ol className="gate-list" key={JSON.stringify(policies)}>
        {STAGES.map((stage, i) => {
          const state = i < decision.decidedAt ? 'pass' : i === decision.decidedAt ? (decision.allowed ? 'pass' : 'fail') : 'waiting';
          return (
            <li key={stage} className={`gate ${state}${i > decision.decidedAt ? ' blocked' : ''}`}>
              <span className="gate-mark" aria-hidden="true">
                {state === 'pass' ? '✓' : state === 'fail' ? '✕' : i + 1}
              </span>
              <span>
                <b>{stage}</b>
                <small>{i > decision.decidedAt ? 'not needed' : i === decision.decidedAt ? 'decided here' : 'checked'}</small>
              </span>
            </li>
          );
        })}
      </ol>

      <p className={`outcome ${decision.allowed ? 'c-green' : 'c-red'}`} aria-live="polite" key={decision.reason}>
        {decision.allowed ? 'Allowed. ' : 'Denied. '}
        {decision.reason}
      </p>
    </div>
  );
}
