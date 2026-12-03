/**
 * Authorization Code + PKCE, one message at a time.
 * At the step where the code passes through the browser, the reader can let an attacker
 * steal it, with PKCE on or off, and see why PKCE matters.
 */
import { useState } from 'react';
import { SequenceStage, StepControls, type Lane, type Message } from '../../components/ui';

const LANES: readonly Lane[] = [
  { id: 'browser', label: 'You' },
  { id: 'app', label: 'App' },
  { id: 'auth', label: 'Auth Server' },
  { id: 'api', label: 'API' },
];

interface Step extends Message {
  title: string;
  text: string;
  /** The authorization code is exposed in the browser at this step. */
  codeExposed?: boolean;
}

function steps(pkce: boolean): Step[] {
  return [
    {
      from: 'app',
      to: 'app',
      label: pkce ? 'verifier = random(); challenge = SHA256(verifier)' : 'state = random()',
      title: 'Prepare',
      text: pkce
        ? 'The app makes a one-time secret, the code_verifier, and keeps it. Only its hash, the code_challenge, will travel.'
        : 'The app makes a random state value to recognise the reply later.',
    },
    {
      from: 'browser',
      to: 'auth',
      label: `/authorize?client_id&scope&state${pkce ? '&code_challenge' : ''}`,
      title: 'Send You to Sign In',
      text: 'The app redirects your browser to the auth server, saying which app it is and what it wants (scopes).',
    },
    {
      from: 'auth',
      to: 'auth',
      label: 'Sign in + “Allow access?”',
      title: 'You Sign In and Approve',
      text: 'You type your password on the auth server’s own page. The app never sees it. Then you approve the scopes.',
      colour: 'purple',
    },
    {
      from: 'auth',
      to: 'browser',
      label: '302 → /callback?code=…&state=…',
      title: 'A Code Comes Back',
      text: 'The auth server sends you back with a short-lived code. It travels through the browser, where it could leak: history, logs, a malicious app.',
      codeExposed: true,
      colour: 'orange',
    },
    {
      from: 'browser',
      to: 'app',
      label: 'code + state',
      title: 'App Checks the State',
      text: 'The app checks state matches what it made. That stops someone else’s login being slipped into your session (CSRF).',
      codeExposed: true,
      colour: 'orange',
    },
    {
      from: 'app',
      to: 'auth',
      label: `POST /token  code${pkce ? ' + code_verifier' : ' + client_secret'}`,
      title: 'Swap the Code for Tokens',
      text: pkce
        ? 'The app sends the code plus the verifier. The auth server hashes the verifier and checks it matches the challenge from step 2.'
        : 'Without PKCE only a client secret proves it’s the app, and browser or mobile apps can’t keep a secret.',
    },
    {
      from: 'auth',
      to: 'app',
      label: 'access_token, refresh_token, id_token',
      title: 'Tokens Arrive',
      text: 'An access token for the API, a refresh token for later, and with OpenID Connect an ID token saying who you are.',
      colour: 'green',
    },
    {
      from: 'app',
      to: 'api',
      label: 'Authorization: Bearer <access_token>',
      title: 'Call the API',
      text: 'The API checks the token and its scopes. It never sees your password either.',
      colour: 'green',
    },
  ];
}

export function AuthCodeFlow() {
  const [pkce, setPkce] = useState(true);
  const [step, setStep] = useState(0);
  const [stolen, setStolen] = useState(false);
  const all = steps(pkce);
  const current = all[step] ?? all[0];
  if (!current) return null;

  function goTo(next: number) {
    setStolen(false);
    setStep(next);
  }

  return (
    <div className="card flow">
      <label className="toggle">
        <input
          type="checkbox"
          role="switch"
          checked={pkce}
          onChange={(e) => {
            setPkce(e.target.checked);
            setStolen(false);
          }}
        />
        <span>Use PKCE</span>
      </label>

      <SequenceStage lanes={LANES} message={current} stepKey={`${step}-${pkce}`} />

      <p className="step-title">
        {step + 1}. {current.title}
      </p>
      <p className="step-text" aria-live="polite">
        {current.text}
      </p>

      {current.codeExposed && (
        <div aria-live="polite">
          {!stolen ? (
            <button type="button" onClick={() => setStolen(true)}>
              An Attacker Steals the Code
            </button>
          ) : (
            <p className={`outcome ${pkce ? 'c-green' : 'c-red'}`}>
              {pkce
                ? 'Attacker posts the code to /token… rejected: invalid_grant. They don’t have the code_verifier.'
                : 'Attacker posts the code to /token and gets your tokens. They’re now you.'}
            </p>
          )}
        </div>
      )}

      <StepControls step={step} total={all.length} onStep={goTo} />
    </div>
  );
}
