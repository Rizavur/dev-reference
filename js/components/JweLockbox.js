// The JWE "lockbox": step through how Alice encrypts a token for Bob.
// Each piece is a box that slides and fades between steps (CSS transitions).

import { html, useState } from '../lib/react.js';

const MODES = {
  oaep: { label: 'RSA-OAEP', alg: 'RSA-OAEP-256' },
  ecdh: { label: 'ECDH-ES', alg: 'ECDH-ES+A256KW' },
  dir: { label: 'dir', alg: 'dir' },
};

const STEPS = [
  'Start',
  'Write the Label',
  'Roll Fresh Randomness',
  'Lock the Payload',
  'Lock the Key',
  'Ship It',
  'Bob Opens It',
];

function explain(step, mode, tampered) {
  switch (step) {
    case 0:
      return 'Alice wants to send Bob a secret payload. Only Bob should be able to read it, and he must be able to tell if anyone changed it on the way.';
    case 1:
      return 'She writes the header, the label on the outside. kid says which of Bob’s keys to use, alg says how the key gets locked, and enc says how the payload gets locked. Anyone can read it.';
    case 2:
      return mode === 'dir'
        ? 'In dir mode Alice and Bob already share a key, so it is used directly as the content key. She still rolls a fresh IV (a nonce, a number used once).'
        : 'She makes a one-time content key, plus an IV (a nonce, a number used once) so the same payload never encrypts the same way twice.';
    case 3:
      return 'AES-GCM locks the payload with the content key and IV. Out come the ciphertext (scrambled bytes) and the auth tag, a tamper seal that also covers the header.';
    case 4:
      if (mode === 'oaep') return 'Now the content key goes into Bob’s padlock: RSA-OAEP encrypts it with Bob’s public key. Only his private key can open it.';
      if (mode === 'ecdh') return 'Alice makes a throwaway key pair and puts its public half in the header as epk. Her throwaway private key plus Bob’s public key give a shared secret that locks the content key. Bob gets the same secret from his private key and epk.';
      return 'Nothing to lock: Bob already holds the shared key. The encrypted-key part of the token stays empty.';
    case 5:
      return 'Each part is base64url-encoded and joined with dots: header.key.iv.ciphertext.tag. Without Bob’s key, everything after the header is gibberish.';
    default:
      return tampered
        ? 'One changed byte and the tag no longer matches. Bob rejects the whole token instead of reading corrupted or forged data.'
        : 'Bob uses kid to pick his key, recovers the content key, decrypts, and checks the tag. It matches, so the payload is genuine. Try tampering with a byte.';
  }
}

/** Where every piece sits for a given step. col = 0..2, row = 0..2 */
function layout(step, mode, tampered) {
  const locking = mode !== 'dir' && step >= 4 && step < 6;
  const showPayload = step < 3 || (step === 6 && !tampered);
  return {
    header: { col: 0, row: 0, show: step >= 1 },
    payload: { col: 0, row: 1, show: showPayload },
    cipher: { col: 0, row: 1, show: !showPayload && step >= 3 },
    key: { col: locking ? 2 : 1, row: 1, show: step >= 2 && !locking },
    lock: { col: 2, row: 1, show: mode !== 'dir' && step < 4 },
    wrapped: { col: 2, row: 1, show: locking },
    tag: { col: 0, row: 2, show: step >= 3 },
    iv: { col: 1, row: 2, show: step >= 2 },
  };
}

const ROW_Y = [0, 62, 140];

function Piece({ at, color, title, sub, kind = '', late = false }) {
  const style = {
    transform: `translate(calc(${at.col} * (100% + 12px)), ${ROW_Y[at.row]}px)`,
  };
  const classes = ['piece', `c-${color}`, kind, at.show ? '' : 'hidden', late ? 'late' : ''];
  return html`
    <div className=${classes.join(' ')} style=${style} aria-hidden=${!at.show}>
      <b>${title}</b>
      ${sub && html`<span>${sub}</span>`}
    </div>
  `;
}

export function JweLockbox() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState('oaep');
  const [tampered, setTampered] = useState(false);

  const at = layout(step, mode, tampered);
  const last = STEPS.length - 1;

  function go(next) {
    setTampered(false);
    setStep(next);
  }

  // The five parts of the finished token light up as they are made.
  const strip = [
    { name: 'Header', color: 'pink', on: step >= 1 },
    { name: mode === 'dir' ? 'Key (empty)' : 'Enc. Key', color: 'orange', on: step >= 4 && mode !== 'dir' },
    { name: 'IV', color: 'yellow', on: step >= 2 },
    { name: 'Ciphertext', color: step === 6 && tampered ? 'red' : 'sky', on: step >= 3 },
    { name: 'Tag', color: step === 6 && tampered ? 'red' : 'green', on: step >= 3 },
  ];

  const headerSub = `kid: bob-key-1 · enc: A256GCM${mode === 'ecdh' && step >= 4 ? ' · epk' : ''}`;
  const tagState = step === 6 ? (tampered ? ['red', 'Tag ✕', 'mismatch'] : ['green', 'Tag ✓', 'matches']) : ['green', 'Auth Tag', 'tamper seal'];

  return html`
    <div className="lockbox">
      <div className="segmented" role="radiogroup" aria-label="Key management mode">
        ${Object.entries(MODES).map(([key, m]) => html`
          <button key=${key} role="radio" aria-checked=${mode === key}
                  className=${mode === key ? 'on' : ''}
                  onClick=${() => { setMode(key); setTampered(false); }}>${m.label}</button>
        `)}
      </div>

      <div className="stage" style=${{ height: '200px' }}>
        <${Piece} at=${at.header} kind="header" color="gray"
                  title=${`Header · alg: ${MODES[mode].alg}`} sub=${headerSub} />
        <${Piece} at=${at.payload} color="purple" title="Payload" sub=${step === 6 ? 'readable again' : 'readable'} />
        <${Piece} at=${at.cipher} color="sky" title="Ciphertext" sub=${tampered ? 'tampered' : 'x9#Qf&2Lz…'} />
        <${Piece} at=${at.key} color="orange"
                  title=${mode === 'dir' ? 'Shared Key' : 'Content Key'}
                  sub=${mode === 'dir' ? 'pre-agreed' : step === 6 ? 'unlocked' : 'one-time'} />
        <${Piece} at=${at.lock} color="pink" title="Bob’s Lock" sub="public key" />
        <${Piece} at=${at.wrapped} color="pink" title="Wrapped Key" sub="Bob-only" late />
        <${Piece} at=${at.tag} kind="small" color=${tagState[0]} title=${tagState[1]} sub=${tagState[2]} />
        <${Piece} at=${at.iv} kind="small" color="yellow" title="IV" sub="random nonce" />
      </div>

      <div className="parts-strip" aria-label="Token parts made so far">
        ${strip.map((p) => html`
          <div key=${p.name} className=${`strip-part c-${p.color} ${p.on ? 'on' : ''}`}>
            ${p.name}<span className="sr-only">${p.on ? ' (made)' : ' (not yet)'}</span>
          </div>
        `)}
      </div>

      <p className="step-title">${step === 0 ? 'Start' : `${step}. ${STEPS[step]}`}</p>
      <p className="step-text" aria-live="polite">${explain(step, mode, tampered)}</p>

      <div className="controls">
        <button aria-label="Previous step" disabled=${step === 0}
                onClick=${() => go(Math.max(0, step - 1))}>‹ Back</button>
        <span className="count">${step + 1} / ${STEPS.length}</span>
        <button className="prominent" onClick=${() => go(step === last ? 0 : step + 1)}>
          ${step === last ? 'Start Over' : 'Next Step'}
        </button>
        <span className="spacer"></span>
        ${step === last && html`
          <button onClick=${() => setTampered((t) => !t)}>
            ${tampered ? 'Undo Tamper' : 'Tamper With a Byte'}
          </button>
        `}
      </div>
    </div>
  `;
}
