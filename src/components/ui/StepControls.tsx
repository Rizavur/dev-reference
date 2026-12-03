import type { ReactNode } from 'react';

interface StepControlsProps {
  /** Zero-based current step. */
  step: number;
  total: number;
  onStep: (step: number) => void;
  /** Extra buttons on the right, such as "Tamper With a Byte". */
  children?: ReactNode;
}

/** Back / "2 of 7" / Next Step controls for step-through demos. Next wraps to the start. */
export function StepControls({ step, total, onStep, children }: StepControlsProps) {
  const last = step === total - 1;
  return (
    <div className="controls">
      <button type="button" disabled={step === 0} onClick={() => onStep(step - 1)}>
        <span aria-hidden="true">‹ </span>Back
      </button>
      <span className="count">
        {step + 1} of {total}
      </span>
      <button type="button" className="prominent" onClick={() => onStep(last ? 0 : step + 1)}>
        {last ? 'Start Over' : 'Next Step'}
      </button>
      <span className="spacer" />
      {children}
    </div>
  );
}
