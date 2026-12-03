/** The classic JWT mistakes, each as a one-line everyday comparison plus its fix. */

interface Attack {
  name: string;
  severity: 'Critical' | 'High' | 'Medium';
  like: string;
  fix: string;
}

const ATTACKS: readonly Attack[] = [
  {
    name: 'alg: none',
    severity: 'Critical',
    like: 'A ticket stamped “no check needed”, and the bouncer believes it.',
    fix: 'Always pass an explicit algorithms allowlist.',
  },
  {
    name: 'Algorithm confusion',
    severity: 'Critical',
    like: 'The guard lets visitors choose the lock, and one lock’s code is printed on the door (the public key).',
    fix: 'Bind each key to exactly one algorithm.',
  },
  {
    name: 'Weak HMAC secret',
    severity: 'High',
    like: 'A 3-digit padlock: take it home and try every code.',
    fix: 'Use 256+ random bits from a secrets manager.',
  },
  {
    name: 'Skipping iss, aud or exp',
    severity: 'High',
    like: 'Accepting a cinema ticket for a different film, or last year’s.',
    fix: 'Check issuer, audience and expiry on every request.',
  },
  {
    name: 'kid injection',
    severity: 'High',
    like: 'Letting the visitor tell the guard which drawer holds the master key.',
    fix: 'kid is a lookup into keys you already trust, nothing more.',
  },
  {
    name: 'jku, x5u or jwk headers',
    severity: 'High',
    like: 'A passport that says “to check me, call this number” (the forger’s friend).',
    fix: 'Ignore these headers, or allowlist exact URLs.',
  },
  {
    name: 'Tokens in localStorage',
    severity: 'Medium',
    like: 'Keeping the house key under the doormat: any injected script finds it.',
    fix: 'HttpOnly cookies or a backend-for-frontend.',
  },
  {
    name: 'Weak JWE options',
    severity: 'Medium',
    like: 'A strong safe with an old, pickable lock (RSA1_5, unchecked curves).',
    fix: 'RSA-OAEP-256, a maintained library, a cap on p2c.',
  },
];

const SEVERITY_COLOUR = { Critical: 'c-red', High: 'c-orange', Medium: 'c-yellow' } as const;

export function AttackGrid() {
  return (
    <ul className="attack-grid">
      {ATTACKS.map((attack) => (
        <li key={attack.name} className="attack">
          <div className="attack-head">
            <b>{attack.name}</b>
            <span className={`tag ${SEVERITY_COLOUR[attack.severity]}`}>{attack.severity}</span>
          </div>
          <p className="attack-like">{attack.like}</p>
          <p className="attack-fix">
            <span aria-hidden="true">→ </span>
            <span className="sr-only">Fix: </span>
            {attack.fix}
          </p>
        </li>
      ))}
    </ul>
  );
}
