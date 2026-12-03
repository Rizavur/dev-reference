/**
 * A tiny animated sequence diagram: vertical lanes (actors) and one message at a time
 * travelling between them. Shared by any topic that explains a protocol step by step.
 */
import type { CSSProperties } from 'react';

export interface Lane {
  id: string;
  label: string;
}

export interface Message {
  from: string;
  to: string;
  /** Short text on the arrow, such as "POST /token". */
  label: string;
  /** Colour helper name: 'blue', 'green', 'red'… */
  colour?: string;
}

interface SequenceStageProps {
  lanes: readonly Lane[];
  message: Message;
  /** Changing this replays the animation. */
  stepKey: string | number;
}

export function SequenceStage({ lanes, message, stepKey }: SequenceStageProps) {
  const centre = (id: string): number => {
    const index = lanes.findIndex((lane) => lane.id === id);
    return ((index + 0.5) / lanes.length) * 100;
  };
  const from = centre(message.from);
  const to = centre(message.to);
  const self = message.from === message.to;
  const left = Math.min(from, to);
  const width = Math.abs(to - from);

  return (
    <div className={`sequence c-${message.colour ?? 'blue'}`}>
      <div className="lanes" style={{ gridTemplateColumns: `repeat(${lanes.length}, minmax(0, 1fr))` }}>
        {lanes.map((lane) => (
          <div
            key={lane.id}
            className={`lane ${lane.id === message.from || lane.id === message.to ? 'active' : ''}`}
          >
            <span>{lane.label}</span>
          </div>
        ))}
      </div>

      <div className="wire" key={stepKey}>
        {lanes.map((lane) => (
          <span key={lane.id} className="lane-line" style={{ left: `${centre(lane.id)}%` }} />
        ))}
        {self ? (
          <span className="self-ring" style={{ left: `${from}%` }} />
        ) : (
          <>
            <span
              className={`arrow ${to > from ? 'right' : 'left'}`}
              style={{ left: `${left}%`, width: `${width}%` }}
            />
            <span
              className="packet"
              style={{ '--from': `${from}%`, '--to': `${to}%` } as CSSProperties}
            />
          </>
        )}
      </div>

      <p className="wire-label" key={`label-${stepKey}`}>
        <code>{message.label}</code>
      </p>
    </div>
  );
}
