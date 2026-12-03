/**
 * Token validation as airport security: the token walks through each checkpoint
 * in order, and the first failed check stops it.
 */
import { CheckGates, type Gate, type GateScenario } from '../../components/ui';

const GATES: readonly Gate[] = [
  { name: 'Format', asks: '3 parts, valid base64url?' },
  { name: 'Algorithm', asks: 'alg on our allowlist?' },
  { name: 'Signature', asks: 'Matches our key?' },
  { name: 'Expiry', asks: 'exp still in the future?' },
  { name: 'Issuer', asks: 'iss is our auth server?' },
  { name: 'Audience', asks: 'aud includes this API?' },
];

type Scenario = 'valid' | 'none' | 'forged' | 'expired' | 'audience';

const SCENARIOS: Record<Scenario, GateScenario> = {
  valid: { label: 'Valid', item: 'alg: ES256 · exp: in 10 min · aud: orders-api', failsAt: null, reason: 'Boarded: every check passed.' },
  none: { label: 'alg: none', item: 'alg: none · no signature', failsAt: 1, reason: '“none” is not on the allowlist.' },
  forged: { label: 'Forged', item: 'role changed to admin after signing', failsAt: 2, reason: 'The signature no longer matches the content.' },
  expired: { label: 'Expired', item: 'exp: 2 hours ago', failsAt: 3, reason: 'It expired 2 hours ago.' },
  audience: { label: 'Wrong API', item: 'aud: billing-api', failsAt: 5, reason: 'This token was issued for the billing API.' },
};

export function ValidationGates() {
  return <CheckGates label="Token to check" itemLabel="Token" gates={GATES} scenarios={SCENARIOS} initial="valid" />;
}
