/**
 * A protocol explained one message at a time: an animated SequenceStage,
 * the step's title and explanation, and Back / Next controls.
 */
import { useState, type ReactNode } from 'react';
import { SequenceStage, type Lane, type Message } from './SequenceStage';
import { StepControls } from './StepControls';

export interface FlowStep extends Message {
  title: string;
  text: string;
}

interface FlowStepperProps {
  lanes: readonly Lane[];
  steps: readonly FlowStep[];
  /** Optional extra content for a step, such as an attack button. */
  extra?: (step: FlowStep, index: number) => ReactNode;
}

export function FlowStepper({ lanes, steps, extra }: FlowStepperProps) {
  const [index, setIndex] = useState(0);
  const step = steps[index] ?? steps[0];
  if (!step) return null;

  return (
    <div className="card flow">
      <SequenceStage lanes={lanes} message={step} stepKey={index} />
      <p className="step-title">
        {index + 1}. {step.title}
      </p>
      <p className="step-text" aria-live="polite">
        {step.text}
      </p>
      {extra?.(step, index)}
      <StepControls step={index} total={steps.length} onStep={setIndex} />
    </div>
  );
}
