/**
 * The JWE "lockbox": step through how Alice encrypts a token for Bob.
 * Each piece is a box that slides and fades between steps (CSS transitions
 * on transform and opacity, switched off by Reduce Motion).
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Mode = 'oaep' | 'ecdh' | 'dir';

const MODES: Record<Mode, { label: string; alg: string }> = {
  oaep: { label: 'RSA-OAEP', alg: 'RSA-OAEP-256' },
  ecdh: { label: 'ECDH-ES', alg: 'ECDH-ES+A256KW' },
  dir: { label: 'dir', alg: 'dir' },
};

const MODE_OPTIONS: readonly SegmentOption<Mode>[] = (Object.keys(MODES) as Mode[]).map((m) => ({
  value: m,
  label: MODES[m].label,
}));

const STEP_TITLES = [
  'Start',
  'Write the Label',
  'Roll Fresh Randomness',
  'Lock the Payload',
  'Lock the Key',
  'Ship It',
  'Bob Opens It',
] as const;

const LAST_STEP = STEP_TITLES.length - 1;

function explain(step: number, mode: Mode, tampered: boolean): string {
  switch (step) {
    case 0:
      return 'Alice wants to send Bob a secret payload. Only Bob should be able to read it, and he must be able to tell if anyone changed it on the way.';
    case 1:
      return 'She writes the header, the label on the outside. kid says which of Bob’s keys to use, alg says how the key gets locked, and enc says how the payload gets locked. Anyone can read it.';
    case 2:
      return mode === 'dir'
        ? 'In dir mode Alice and Bob already share a key, so it is used directly as the content key. She still rolls a fresh IV (a nonce: a number used once).'
        : 'She makes a one-time content key, plus an IV (a nonce: a number used once) so the same payload never encrypts the same way twice.';
    case 3:
      return 'AES-GCM locks the payload with the content key and IV. Out come the ciphertext (scrambled bytes) and the auth tag, a tamper seal that also covers the header.';
    case 4:
      if (mode === 'oaep') {
        return 'Now the content key goes into Bob’s padlock: RSA-OAEP encrypts it with Bob’s public key. Only his private key can open it.';
      }
      if (mode === 'ecdh') {
        return 'Alice makes a throwaway key pair and puts its public half in the header as epk. Her throwaway private key plus Bob’s public key give a shared secret that locks the content key. Bob gets the same secret from his private key and epk.';
      }
      return 'Nothing to lock: Bob already holds the shared key, so the encrypted-key part of the token stays empty.';
    case 5:
      return 'Each part is base64url-encoded and joined with dots: header.key.iv.ciphertext.tag. Without Bob’s key, everything after the header is gibberish.';
    default:
      return tampered
        ? 'One changed byte and the tag no longer matches. Bob rejects the whole token instead of reading corrupted or forged data.'
        : 'Bob uses kid to pick his key, recovers the content key, decrypts, and checks the tag. It matches, so the payload is genuine. Try tampering with a byte.';
  }
}

interface Spot {
  /** Column 0–2 and row 0–2 on the stage. */
  col: 0 | 1 | 2;
  row: 0 | 1 | 2;
  visible: boolean;
}

type PieceName = 'header' | 'payload' | 'cipher' | 'key' | 'lock' | 'wrapped' | 'tag' | 'iv';

/** Where every piece sits for a given step. */
function layout(step: number, mode: Mode, tampered: boolean): Record<PieceName, Spot> {
  const locking = mode !== 'dir' && step >= 4 && step < LAST_STEP;
  const showPayload = step < 3 || (step === LAST_STEP && !tampered);
  return {
    header: { col: 0, row: 0, visible: step >= 1 },
    payload: { col: 0, row: 1, visible: showPayload },
    cipher: { col: 0, row: 1, visible: !showPayload && step >= 3 },
    key: { col: locking ? 2 : 1, row: 1, visible: step >= 2 && !locking },
    lock: { col: 2, row: 1, visible: mode !== 'dir' && step < 4 },
    wrapped: { col: 2, row: 1, visible: locking },
    tag: { col: 0, row: 2, visible: step >= 3 },
    iv: { col: 1, row: 2, visible: step >= 2 },
  };
}

const ROW_Y = [0, 62, 140] as const;

interface PieceProps {
  spot: Spot;
  colour: string;
  title: string;
  sub?: string;
  variant?: 'header' | 'small';
  /** Fade in after the others have moved. */
  late?: boolean;
}

function Piece({ spot, colour, title, sub, variant, late = false }: PieceProps) {
  const classes = ['piece', `c-${colour}`, variant, spot.visible ? '' : 'hidden', late ? 'late' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={classes}
      style={{ transform: `translate(calc(${spot.col} * (100% + 12px)), ${ROW_Y[spot.row]}px)` }}
      aria-hidden={!spot.visible}
    >
      <b>{title}</b>
      {sub && <span>{sub}</span>}
    </div>
  );
}

export function JweLockbox() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>('oaep');
  const [tampered, setTampered] = useState(false);

  const spots = layout(step, mode, tampered);
  const opened = step === LAST_STEP;

  function goTo(next: number) {
    setTampered(false);
    setStep(next);
  }

  function changeMode(next: Mode) {
    setMode(next);
    setTampered(false);
  }

  // The five parts of the finished token light up as they are made.
  const strip = [
    { name: 'Header', colour: 'pink', made: step >= 1 },
    { name: mode === 'dir' ? 'Key (empty)' : 'Enc. Key', colour: 'orange', made: step >= 4 && mode !== 'dir' },
    { name: 'IV', colour: 'yellow', made: step >= 2 },
    { name: 'Ciphertext', colour: opened && tampered ? 'red' : 'sky', made: step >= 3 },
    { name: 'Tag', colour: opened && tampered ? 'red' : 'green', made: step >= 3 },
  ];

  const headerSub = `kid: bob-key-1 · enc: A256GCM${mode === 'ecdh' && step >= 4 ? ' · epk' : ''}`;
  const tag = !opened
    ? { colour: 'green', title: 'Auth Tag', sub: 'tamper seal' }
    : tampered
      ? { colour: 'red', title: 'Tag ✕', sub: 'mismatch' }
      : { colour: 'green', title: 'Tag ✓', sub: 'matches' };

  return (
    <div className="lockbox">
      <SegmentedControl label="Key management mode" options={MODE_OPTIONS} value={mode} onChange={changeMode} />

      <div className="stage" aria-hidden="true">
        <Piece spot={spots.header} variant="header" colour="gray" title={`Header · alg: ${MODES[mode].alg}`} sub={headerSub} />
        <Piece spot={spots.payload} colour="purple" title="Payload" sub={opened ? 'readable again' : 'readable'} />
        <Piece spot={spots.cipher} colour="sky" title="Ciphertext" sub={tampered ? 'tampered' : 'x9#Qf&2Lz…'} />
        <Piece
          spot={spots.key}
          colour="orange"
          title={mode === 'dir' ? 'Shared Key' : 'Content Key'}
          sub={mode === 'dir' ? 'pre-agreed' : opened ? 'unlocked' : 'one-time'}
        />
        <Piece spot={spots.lock} colour="pink" title="Bob’s Lock" sub="public key" />
        <Piece spot={spots.wrapped} colour="pink" title="Wrapped Key" sub="Bob-only" late />
        <Piece spot={spots.tag} variant="small" colour={tag.colour} title={tag.title} sub={tag.sub} />
        <Piece spot={spots.iv} variant="small" colour="yellow" title="IV" sub="random nonce" />
      </div>

      <ol className="parts-strip" aria-label="Token parts">
        {strip.map((part) => (
          <li key={part.name} className={`strip-part c-${part.colour}${part.made ? ' on' : ''}`}>
            {part.name}
            <span className="sr-only">{part.made ? ', made' : ', not made yet'}</span>
          </li>
        ))}
      </ol>

      <p className="step-title">{step === 0 ? 'Start' : `${step}. ${STEP_TITLES[step]}`}</p>
      <p className="step-text" aria-live="polite">
        {explain(step, mode, tampered)}
      </p>

      <div className="controls">
        <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)}>
          <span aria-hidden="true">‹ </span>Back
        </button>
        <span className="count">
          {step + 1} of {STEP_TITLES.length}
        </span>
        <button type="button" className="prominent" onClick={() => goTo(opened ? 0 : step + 1)}>
          {opened ? 'Start Over' : 'Next Step'}
        </button>
        <span className="spacer" />
        {opened && (
          <button type="button" aria-pressed={tampered} onClick={() => setTampered((t) => !t)}>
            {tampered ? 'Undo Tamper' : 'Tamper With a Byte'}
          </button>
        )}
      </div>
    </div>
  );
}
