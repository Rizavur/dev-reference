/**
 * Diffie-Hellman as paint mixing: Alice and Bob end up with the same secret colour,
 * while Eve, who sees everything sent in public, can't make it.
 */
import { useState } from 'react';
import { SegmentedControl, StepControls, type SegmentOption } from '../../components/ui';
import { colourOf, mix, samePaint, type Paint } from './paint';

const COMMON: Paint = ['#f5d142'];
const SECRETS = [
  { name: 'Red', hex: '#e4572e' },
  { name: 'Blue', hex: '#2e86de' },
  { name: 'Green', hex: '#3fae5a' },
  { name: 'Purple', hex: '#8e44ad' },
] as const;

const SECRET_OPTIONS: readonly SegmentOption<string>[] = SECRETS.map((s) => ({ value: s.hex, label: s.name }));

const STEPS = [
  { title: 'Agree a Public Colour', text: 'They shout a starting colour across the room. Everyone, including Eve, hears it.' },
  { title: 'Pick Secret Colours', text: 'Each picks a secret colour and never sends it anywhere.' },
  { title: 'Swap Mixtures in Public', text: 'Each mixes their secret into the public colour and sends the mixture. Eve sees both mixtures, but can’t un-mix paint.' },
  { title: 'Add Your Secret Again', text: 'Each adds their own secret to the other’s mixture. Same three ingredients, so the same colour. That’s their shared key.' },
] as const;

function Swatch({ paint, label, show = true }: { paint: Paint; label: string; show?: boolean }) {
  return (
    <div className={`swatch ${show ? '' : 'hidden'}`} aria-hidden={!show}>
      <span className="swatch-colour" style={{ background: colourOf(paint) }} />
      <small>{label}</small>
    </div>
  );
}

export function PaintMixing() {
  const [step, setStep] = useState(0);
  const [aliceSecret, setAliceSecret] = useState<string>(SECRETS[0].hex);
  const [bobSecret, setBobSecret] = useState<string>(SECRETS[1].hex);

  const alicePublic = mix(COMMON, [aliceSecret]);
  const bobPublic = mix(COMMON, [bobSecret]);
  const aliceShared = mix(bobPublic, [aliceSecret]);
  const bobShared = mix(alicePublic, [bobSecret]);
  const eveGuess = mix(alicePublic, bobPublic);
  const current = STEPS[step] ?? STEPS[0];

  return (
    <div className="card paint">
      <div className="paint-grid">
        <div className="paint-col">
          <b>Alice</b>
          <Swatch paint={[aliceSecret]} label="secret" show={step >= 1} />
          <Swatch paint={aliceShared} label="shared key" show={step >= 3} />
        </div>
        <div className="paint-col public">
          <b>Public (Eve Sees)</b>
          <Swatch paint={COMMON} label="starting colour" />
          <div className="swatch-pair">
            <Swatch paint={alicePublic} label="Alice’s mix" show={step >= 2} />
            <Swatch paint={bobPublic} label="Bob’s mix" show={step >= 2} />
          </div>
          <Swatch paint={eveGuess} label="Eve’s best try" show={step >= 3} />
        </div>
        <div className="paint-col">
          <b>Bob</b>
          <Swatch paint={[bobSecret]} label="secret" show={step >= 1} />
          <Swatch paint={bobShared} label="shared key" show={step >= 3} />
        </div>
      </div>

      <p className="step-title">
        {step + 1}. {current.title}
      </p>
      <p className="step-text" aria-live="polite">
        {current.text}
      </p>
      {step >= 3 && (
        <p className={`outcome ${samePaint(aliceShared, bobShared) ? 'c-green' : 'c-red'}`}>
          Alice and Bob match. Eve’s colour is off, because she mixed in the public colour twice.
        </p>
      )}

      {step >= 1 && (
        <div className="paint-pickers">
          <span className="field-label">Alice’s secret</span>
          <SegmentedControl label="Alice’s secret" options={SECRET_OPTIONS} value={aliceSecret} onChange={setAliceSecret} />
          <span className="field-label">Bob’s secret</span>
          <SegmentedControl label="Bob’s secret" options={SECRET_OPTIONS} value={bobSecret} onChange={setBobSecret} />
        </div>
      )}

      <StepControls step={step} total={STEPS.length} onStep={setStep} />
    </div>
  );
}
