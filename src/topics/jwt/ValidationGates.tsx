/**
 * Token validation as airport security: the token walks through each checkpoint
 * in order, and the first failed check stops it.
 */
import { useEffect, useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Scenario = 'valid' | 'none' | 'forged' | 'expired' | 'audience';

const GATES = [
  { name: 'Format', asks: '3 parts, valid base64url?' },
  { name: 'Algorithm', asks: 'alg on our allowlist?' },
  { name: 'Signature', asks: 'Matches our key?' },
  { name: 'Expiry', asks: 'exp still in the future?' },
  { name: 'Issuer', asks: 'iss is our auth server?' },
  { name: 'Audience', asks: 'aud includes this API?' },
] as const;

interface ScenarioInfo {
  label: string;
  /** What is notable about this token. */
  token: string;
  /** Index of the gate that stops it, or null if it passes. */
  failsAt: number | null;
  reason: string;
}

const SCENARIOS: Record<Scenario, ScenarioInfo> = {
  valid: { label: 'Valid', token: 'alg: ES256 · exp: in 10 min · aud: orders-api', failsAt: null, reason: 'Boarded: every check passed.' },
  none: { label: 'alg: none', token: 'alg: none · no signature', failsAt: 1, reason: '“none” is not on the allowlist.' },
  forged: { label: 'Forged', token: 'role changed to admin after signing', failsAt: 2, reason: 'The signature no longer matches the content.' },
  expired: { label: 'Expired', token: 'exp: 2 hours ago', failsAt: 3, reason: 'It expired 2 hours ago.' },
  audience: { label: 'Wrong API', token: 'aud: billing-api', failsAt: 5, reason: 'This token was issued for the billing API.' },
};

const OPTIONS: readonly SegmentOption<Scenario>[] = (Object.keys(SCENARIOS) as Scenario[]).map((s) => ({
  value: s,
  label: SCENARIOS[s].label,
}));

const STEP_MS = 420;

const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One walk through the gates. Re-mounted (via key) for each new run, so it starts fresh. */
function GateRun({ info }: { info: ScenarioInfo }) {
  const lastGate = info.failsAt ?? GATES.length - 1;
  /** How many gates the token has reached so far. */
  const [reached, setReached] = useState(() => (prefersReducedMotion() ? lastGate + 1 : 0));

  // Move one gate forward at a time until the token stops.
  useEffect(() => {
    if (reached > lastGate) return undefined;
    const timer = setTimeout(() => setReached((n) => n + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [reached, lastGate]);

  const finished = reached > lastGate;

  return (
    <>
      <ol className="gate-list">
        {GATES.map((gate, i) => {
          const state = i >= reached ? 'waiting' : i === info.failsAt ? 'fail' : 'pass';
          const blocked = info.failsAt !== null && i > info.failsAt;
          return (
            <li key={gate.name} className={`gate ${state}${blocked ? ' blocked' : ''}`}>
              <span className="gate-mark" aria-hidden="true">
                {state === 'pass' ? '✓' : state === 'fail' ? '✕' : i + 1}
              </span>
              <span>
                <b>{gate.name}</b>
                <small>{gate.asks}</small>
              </span>
              <span className="sr-only">
                {state === 'pass' ? 'passed' : state === 'fail' ? 'failed' : blocked ? 'never reached' : 'waiting'}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={`outcome ${!finished ? 'c-gray' : info.failsAt === null ? 'c-green' : 'c-red'}`} aria-live="polite">
        {!finished
          ? 'Checking…'
          : info.failsAt === null
            ? info.reason
            : `Stopped at ${GATES[info.failsAt]?.name ?? ''}: ${info.reason}`}
      </p>
    </>
  );
}

export function ValidationGates() {
  const [scenario, setScenario] = useState<Scenario>('valid');
  const [run, setRun] = useState(0);
  const info = SCENARIOS[scenario];

  return (
    <div className="card gates">
      <SegmentedControl label="Token to check" options={OPTIONS} value={scenario} onChange={setScenario} />
      <p className="gate-token">
        <span className="gate-token-label">Token</span> {info.token}
      </p>
      <GateRun key={`${scenario}-${run}`} info={info} />
      <div className="row">
        <button type="button" className="small" onClick={() => setRun((r) => r + 1)}>
          Run Again
        </button>
      </div>
    </div>
  );
}
