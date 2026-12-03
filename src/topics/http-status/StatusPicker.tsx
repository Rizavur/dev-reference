/**
 * "Which status code should I return?": answer a few questions, get the code.
 * A small decision tree; Back steps up one question.
 */
import { useState } from 'react';

interface Outcome {
  code: number;
  name: string;
  like: string;
}

interface Choice {
  label: string;
  next: string | Outcome;
}

interface Question {
  ask: string;
  choices: readonly Choice[];
}

const TREE: Record<string, Question> = {
  start: {
    ask: 'How did the request go?',
    choices: [
      { label: 'It worked', next: 'success' },
      { label: 'The client got something wrong', next: 'client' },
      { label: 'The server or something behind it failed', next: 'server' },
      { label: 'The thing is somewhere else', next: 'redirect' },
    ],
  },
  success: {
    ask: 'What did it do?',
    choices: [
      { label: 'Returned data', next: { code: 200, name: 'OK', like: 'Here’s your meal.' } },
      { label: 'Created something new', next: { code: 201, name: 'Created', like: 'Your table is booked; here’s the booking number (Location header).' } },
      { label: 'Accepted it, will finish later', next: { code: 202, name: 'Accepted', like: 'Order taken; we’ll call you when it’s ready.' } },
      { label: 'Worked, nothing to send back', next: { code: 204, name: 'No Content', like: 'Done. Nothing to hand you.' } },
    ],
  },
  client: {
    ask: 'What’s wrong with the request?',
    choices: [
      { label: 'Malformed: bad JSON, missing fields', next: { code: 400, name: 'Bad Request', like: 'We couldn’t read your order slip.' } },
      { label: 'Not signed in, or the token is bad', next: { code: 401, name: 'Unauthorized', like: 'No ticket: show some ID at the door.' } },
      { label: 'Signed in, but not allowed', next: { code: 403, name: 'Forbidden', like: 'Valid ticket, but not for the VIP area.' } },
      { label: 'It doesn’t exist', next: { code: 404, name: 'Not Found', like: 'That dish isn’t on the menu.' } },
      { label: 'That method isn’t supported here', next: { code: 405, name: 'Method Not Allowed', like: 'You can’t order takeaway from the bar.' } },
      { label: 'Clashes with the current state', next: { code: 409, name: 'Conflict', like: 'That table was just booked by someone else.' } },
      { label: 'Valid format, fails the rules', next: { code: 422, name: 'Unprocessable Content', like: 'We read it fine, but you can’t book for −2 people.' } },
      { label: 'Too many requests', next: { code: 429, name: 'Too Many Requests', like: 'Slow down: one order a minute (Retry-After).' } },
    ],
  },
  server: {
    ask: 'What failed?',
    choices: [
      { label: 'Our own code crashed or hit a bug', next: { code: 500, name: 'Internal Server Error', like: 'The kitchen is on fire.' } },
      { label: 'A service we depend on sent garbage', next: { code: 502, name: 'Bad Gateway', like: 'Our supplier delivered spoiled ingredients.' } },
      { label: 'Overloaded or down for maintenance', next: { code: 503, name: 'Service Unavailable', like: 'Closed for cleaning; back in 10 minutes (Retry-After).' } },
      { label: 'A service we depend on timed out', next: { code: 504, name: 'Gateway Timeout', like: 'The supplier never turned up.' } },
    ],
  },
  redirect: {
    ask: 'Where is it?',
    choices: [
      { label: 'Moved for good', next: { code: 308, name: 'Permanent Redirect', like: 'We moved to a new address. Update your contacts. (301 if only GETs matter.)' } },
      { label: 'Elsewhere for now', next: { code: 307, name: 'Temporary Redirect', like: 'Today we’re serving from the other branch. (302 if only GETs matter.)' } },
      { label: 'After a form POST, show a page', next: { code: 303, name: 'See Other', like: 'Order placed; please collect your receipt over there.' } },
      { label: 'Your cached copy is still current', next: { code: 304, name: 'Not Modified', like: 'You already have today’s menu.' } },
    ],
  },
};

const CLASS_COLOUR: Record<number, string> = { 2: 'c-green', 3: 'c-sky', 4: 'c-orange', 5: 'c-red' };

export function StatusPicker() {
  /** The questions answered so far, as node ids. */
  const [path, setPath] = useState<string[]>(['start']);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const nodeId = path[path.length - 1] ?? 'start';
  const question = TREE[nodeId];

  function choose(choice: Choice) {
    if (typeof choice.next === 'string') setPath((p) => [...p, choice.next as string]);
    else setOutcome(choice.next);
  }

  function back() {
    if (outcome) setOutcome(null);
    else setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
  }

  return (
    <div className="card picker">
      {outcome ? (
        <div className={`picked ${CLASS_COLOUR[Math.floor(outcome.code / 100)] ?? 'c-gray'}`} key={outcome.code} aria-live="polite">
          <span className="picked-code">{outcome.code}</span>
          <b>{outcome.name}</b>
          <p>{outcome.like}</p>
        </div>
      ) : (
        question && (
          <div key={nodeId}>
            <p className="step-title">{question.ask}</p>
            <div className="choice-list">
              {question.choices.map((choice) => (
                <button type="button" key={choice.label} className="choice" onClick={() => choose(choice)}>
                  {choice.label}
                  <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </div>
        )
      )}
      <div className="row">
        <button type="button" disabled={path.length === 1 && !outcome} onClick={back}>
          <span aria-hidden="true">‹ </span>Back
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            setPath(['start']);
            setOutcome(null);
          }}
        >
          Start Over
        </button>
      </div>
    </div>
  );
}
