/**
 * Who holds which key? Pick an algorithm and the keys change hands.
 * The point: with HS256 every verifier can also forge tokens;
 * with asymmetric algorithms only the issuer can sign.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Algorithm = 'HS256' | 'RS256' | 'ES256' | 'EdDSA';
type KeyKind = 'secret' | 'private' | 'public';

interface AlgorithmInfo {
  family: string;
  symmetric: boolean;
  facts: readonly (readonly [label: string, value: string])[];
}

const ALGORITHMS: Record<Algorithm, AlgorithmInfo> = {
  HS256: {
    family: 'HMAC with SHA-256 (symmetric)',
    symmetric: true,
    facts: [
      ['Key', 'Shared secret, 256+ random bits'],
      ['Signature', '32 bytes'],
      ['Speed', 'Fastest'],
      ['Use When', 'One service both issues and verifies'],
    ],
  },
  RS256: {
    family: 'RSA PKCS#1 v1.5 with SHA-256',
    symmetric: false,
    facts: [
      ['Key', 'RSA, 2048 bits or more'],
      ['Signature', '256 bytes (2048-bit key)'],
      ['Speed', 'Slow to sign, fast to verify'],
      ['Use When', 'You need the widest support (OIDC default)'],
    ],
  },
  ES256: {
    family: 'ECDSA on P-256 with SHA-256',
    symmetric: false,
    facts: [
      ['Key', 'Elliptic curve P-256'],
      ['Signature', '64 bytes'],
      ['Speed', 'Fast, small tokens'],
      ['Use When', 'A modern default with broad support'],
    ],
  },
  EdDSA: {
    family: 'Ed25519',
    symmetric: false,
    facts: [
      ['Key', 'Curve25519'],
      ['Signature', '64 bytes'],
      ['Speed', 'Fastest asymmetric, deterministic'],
      ['Use When', 'Every library you rely on supports it'],
    ],
  },
};

const OPTIONS: readonly SegmentOption<Algorithm>[] = (Object.keys(ALGORITHMS) as Algorithm[]).map((a) => ({
  value: a,
  label: a,
}));

const KEY_LOOK: Record<KeyKind, { colour: string; label: string }> = {
  secret: { colour: 'orange', label: 'Secret · sign + verify' },
  private: { colour: 'pink', label: 'Private · sign' },
  public: { colour: 'green', label: 'Public · verify' },
};

function KeyBadge({ kind }: { kind: KeyKind }) {
  const look = KEY_LOOK[kind];
  return <span className={`key c-${look.colour}`}>{look.label}</span>;
}

const PARTIES = [
  { name: 'Auth Server', role: 'issues tokens', issuer: true },
  { name: 'Orders API', role: 'checks tokens', issuer: false },
  { name: 'Billing API', role: 'checks tokens', issuer: false },
] as const;

export function SigningModels() {
  const [algorithm, setAlgorithm] = useState<Algorithm>('HS256');
  /** The algorithm for which the Billing API last tried to forge a token. */
  const [forgedWith, setForgedWith] = useState<Algorithm | null>(null);
  const info = ALGORITHMS[algorithm];
  const forgeTried = forgedWith === algorithm;

  const keyFor = (issuer: boolean): KeyKind => {
    if (info.symmetric) return 'secret';
    return issuer ? 'private' : 'public';
  };

  return (
    <div className="signing">
      <SegmentedControl label="Signing algorithm" options={OPTIONS} value={algorithm} onChange={setAlgorithm} />
      <p className="muted">{info.family}</p>

      {/* The key re-mounts the badges when the model changes, replaying their pop-in. */}
      <div className="parties" key={info.symmetric ? 'symmetric' : 'asymmetric'}>
        {PARTIES.map((party) => (
          <div className="party" key={party.name}>
            <b>{party.name}</b>
            <span>{party.role}</span>
            <KeyBadge kind={keyFor(party.issuer)} />
          </div>
        ))}
      </div>

      <p className="analogy-inline">
        {info.symmetric
          ? 'Like one rubber stamp, copied for every office: anyone who can check the stamp can also stamp.'
          : 'Like one stamp locked at HQ, with a photo of it in every office: offices can compare, never stamp.'}
      </p>

      <div className="row between">
        <button type="button" onClick={() => setForgedWith(algorithm)}>
          Billing API Tries to Forge a Token
        </button>
      </div>
      <div aria-live="polite">
        {forgeTried && (
          <p className={`outcome ${info.symmetric ? 'c-red' : 'c-green'}`} key={algorithm}>
            {info.symmetric
              ? 'It works: Billing signs role: admin with the shared secret, and Orders API accepts it.'
              : 'It fails: Billing only has the public key, which can verify but cannot sign.'}
          </p>
        )}
      </div>

      <dl className="facts">
        {info.facts.map(([label, value]) => (
          <div className="fact" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
