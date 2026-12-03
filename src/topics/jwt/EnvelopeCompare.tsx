/**
 * JWS vs JWE as everyday objects: a postcard with a wax seal vs a locked box.
 * A stranger tries to read each one, then tries to change each one.
 */
import { useState } from 'react';

type Action = 'idle' | 'read' | 'edit';

interface Outcome {
  tone: 'neutral' | 'good' | 'bad';
  text: string;
}

const OUTCOMES: Record<'jws' | 'jwe', Record<Action, Outcome>> = {
  jws: {
    idle: { tone: 'neutral', text: 'On its way to the API…' },
    read: { tone: 'bad', text: 'Read it easily: base64 is not a lock' },
    edit: { tone: 'good', text: 'Seal broken, so the API rejects it' },
  },
  jwe: {
    idle: { tone: 'neutral', text: 'On its way to Bob…' },
    read: { tone: 'good', text: 'Only sees scrambled bytes' },
    edit: { tone: 'good', text: 'Tamper seal fails, so Bob rejects it' },
  },
};

function OutcomeLine({ outcome }: { outcome: Outcome }) {
  const colour = { neutral: 'c-gray', good: 'c-green', bad: 'c-red' }[outcome.tone];
  return (
    <p className={`outcome ${colour}`} key={outcome.text}>
      {outcome.text}
    </p>
  );
}

export function EnvelopeCompare() {
  const [action, setAction] = useState<Action>('idle');
  const edited = action === 'edit';

  return (
    <div className="compare-wrap">
      <div className="compare">
        <div className={`env-card ${action === 'read' ? 'peek' : ''}`}>
          <div className="env-head">
            <b>Signed (JWS)</b>
            <span>A postcard with a wax seal</span>
          </div>
          <div className="postcard">
            <code>sub: user_42</code>
            <code className={edited ? 'struck' : undefined}>
              role: {edited ? <span className="changed">admin</span> : 'reader'}
            </code>
            <span className={`seal ${edited ? 'broken' : ''}`} aria-hidden="true" />
          </div>
          <OutcomeLine outcome={OUTCOMES.jws[action]} />
        </div>

        <div className={`env-card ${action === 'read' ? 'peek' : ''}`}>
          <div className="env-head">
            <b>Encrypted (JWE)</b>
            <span>A locked box only Bob can open</span>
          </div>
          <div className={`lockedbox ${edited ? 'shaken' : ''}`}>
            <code className="scramble">5eym8TW_c8Su</code>
            <code className="scramble">K0ltJ3rpYIzO</code>
            <span className="padlock" aria-hidden="true" />
          </div>
          <OutcomeLine outcome={OUTCOMES.jwe[action]} />
        </div>
      </div>

      <div className="row center">
        <button type="button" aria-pressed={action === 'read'} onClick={() => setAction('read')}>
          A Stranger Reads It
        </button>
        <button type="button" aria-pressed={action === 'edit'} onClick={() => setAction('edit')}>
          A Stranger Changes It
        </button>
        <button type="button" className="ghost" onClick={() => setAction('idle')}>
          Reset
        </button>
      </div>
    </div>
  );
}
