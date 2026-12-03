// Who holds which key? Pick an algorithm and watch the keys move.
// The point: with HS256 every verifier can also forge tokens;
// with asymmetric algorithms only the issuer can sign.

import { html, useState } from '../lib/react.js';

const ALGORITHMS = {
  HS256: {
    family: 'HMAC + SHA-256 (symmetric)',
    symmetric: true,
    facts: [
      ['Key', 'Shared secret, 256+ random bits'],
      ['Signature', '32 bytes'],
      ['Speed', 'Fastest'],
      ['Use when', 'One service both issues and verifies'],
    ],
  },
  RS256: {
    family: 'RSA PKCS#1 v1.5 + SHA-256',
    symmetric: false,
    facts: [
      ['Key', 'RSA, 2048 bits or more'],
      ['Signature', '256 bytes (2048-bit key)'],
      ['Speed', 'Slow to sign, fast to verify'],
      ['Use when', 'You need the widest support (OIDC default)'],
    ],
  },
  ES256: {
    family: 'ECDSA on P-256 + SHA-256',
    symmetric: false,
    facts: [
      ['Key', 'Elliptic curve P-256'],
      ['Signature', '64 bytes'],
      ['Speed', 'Fast, small tokens'],
      ['Use when', 'A modern default with broad support'],
    ],
  },
  EdDSA: {
    family: 'Ed25519',
    symmetric: false,
    facts: [
      ['Key', 'Curve25519'],
      ['Signature', '64 bytes'],
      ['Speed', 'Fastest asymmetric, deterministic'],
      ['Use when', 'Every library you rely on supports it'],
    ],
  },
};

function Key({ kind }) {
  const look = {
    secret: ['orange', 'Secret · sign + verify'],
    private: ['pink', 'Private · sign'],
    public: ['green', 'Public · verify'],
  }[kind];
  return html`<span className=${`key c-${look[0]}`}>${look[1]}</span>`;
}

export function SigningModels() {
  const [alg, setAlg] = useState('HS256');
  const info = ALGORITHMS[alg];
  const apiKey = info.symmetric ? 'secret' : 'public';

  return html`
    <div className="signing">
      <div className="segmented" role="radiogroup" aria-label="Signing algorithm">
        ${Object.keys(ALGORITHMS).map((name) => html`
          <button key=${name} role="radio" aria-checked=${alg === name}
                  className=${alg === name ? 'on' : ''} onClick=${() => setAlg(name)}>${name}</button>
        `)}
      </div>

      <p style=${{ color: 'var(--label-2)', margin: '12px 0 0' }}>${info.family}</p>

      <div className="parties" key=${info.symmetric ? 'sym' : 'asym'}>
        <div className="party">
          <b>Auth Server</b><span>issues tokens</span>
          <${Key} kind=${info.symmetric ? 'secret' : 'private'} />
        </div>
        <div className="party">
          <b>Orders API</b><span>checks tokens</span>
          <${Key} kind=${apiKey} />
        </div>
        <div className="party">
          <b>Billing API</b><span>checks tokens</span>
          <${Key} kind=${apiKey} />
        </div>
      </div>

      <p className="prose" style=${{ margin: '0 0 8px' }}>
        ${info.symmetric
          ? 'Everyone holds the same secret, so any API that can check a token can also mint one. A leak anywhere means forged tokens everywhere.'
          : 'Only the auth server holds the private key. APIs fetch the public key (usually from a JWKS URL) and can verify, but never forge.'}
      </p>

      <div className="facts">
        ${info.facts.map(([k, v]) => html`<div className="fact" key=${k}><small>${k}</small><b>${v}</b></div>`)}
      </div>
    </div>
  `;
}
