// A live sign-and-verify playground using real HS256 tokens.
// Left card: the issuer (your auth server) signs claims.
// Right card: the receiver (your API) decodes and verifies what arrives.

import { html, useState, useEffect } from '../lib/react.js';
import { signHs256, inspectHs256, decodeJson, encodeJson, nowSeconds } from '../lib/encoding.js';

const SECRET = 'correct-horse-battery-staple';

function starterPayload() {
  const now = nowSeconds();
  return JSON.stringify(
    { sub: 'user_42', name: 'Ana Lim', role: 'reader', iat: now, exp: now + 15 * 60 },
    null,
    2,
  );
}

/** Colour the three parts of a token. */
function ColouredToken({ token }) {
  const [h = '', p = '', s = ''] = token.split('.');
  return html`
    <div className="out-token" aria-label="Signed token">
      <span className="h">${h}</span>.<span className="p">${p}</span>.<span className="s">${s}</span>
    </div>
  `;
}

/** Run the checks a real API should run, in order. */
function runChecks(result) {
  if (!result || result.error) return [];
  const now = nowSeconds();
  const { header, payload, signatureValid } = result;
  return [
    { label: 'Algorithm is on the allowlist (HS256)', ok: header.alg === 'HS256' },
    { label: 'Signature matches', ok: signatureValid },
    {
      label: typeof payload.exp === 'number'
        ? `Not expired (exp is ${new Date(payload.exp * 1000).toLocaleTimeString()})`
        : 'Has an expiry (exp)',
      ok: typeof payload.exp === 'number' && payload.exp > now,
    },
    { label: 'Not used before its start time (nbf)', ok: !payload.nbf || payload.nbf <= now },
  ];
}

export function JwtPlayground() {
  // Issuer side
  const [payloadText, setPayloadText] = useState(starterPayload);
  const [issuerSecret, setIssuerSecret] = useState(SECRET);
  const [payloadError, setPayloadError] = useState('');

  // Receiver side
  const [token, setToken] = useState('');
  const [receiverSecret, setReceiverSecret] = useState(SECRET);
  const [result, setResult] = useState(null);

  // Re-sign whenever the issuer changes the claims or the secret.
  useEffect(() => {
    let cancelled = false;
    let payload;
    try {
      payload = JSON.parse(payloadText);
      setPayloadError('');
    } catch {
      setPayloadError('That isn’t valid JSON yet.');
      return undefined;
    }
    signHs256(payload, issuerSecret).then((signed) => {
      if (!cancelled) setToken(signed);
    });
    return () => { cancelled = true; };
  }, [payloadText, issuerSecret]);

  // Re-verify whenever the token or the receiver's secret changes.
  useEffect(() => {
    let cancelled = false;
    if (!token) return undefined;
    inspectHs256(token, receiverSecret).then((r) => {
      if (!cancelled) setResult(r);
    });
    return () => { cancelled = true; };
  }, [token, receiverSecret]);

  // Attacker move: change the payload but keep the old signature.
  function forgeAdmin() {
    const [h, p, s] = token.split('.');
    try {
      const claims = decodeJson(p);
      claims.role = 'admin';
      setToken(`${h}.${encodeJson(claims)}.${s}`);
    } catch {
      /* token was already broken */
    }
  }

  function reset() {
    setPayloadText(starterPayload());
    setIssuerSecret(SECRET);
    setReceiverSecret(SECRET);
  }

  const checks = runChecks(result);
  const accepted = checks.length > 0 && checks.every((c) => c.ok);
  const firstFailure = checks.find((c) => !c.ok);

  return html`
    <div className="play">
      <div className="card">
        <h3>1. Issuer Signs</h3>
        <div>
          <label htmlFor="claims">Claims (payload)</label>
          <textarea id="claims" rows="8" spellCheck="false"
                    value=${payloadText} onChange=${(e) => setPayloadText(e.target.value)} />
          ${payloadError && html`<p className="error" role="alert">${payloadError}</p>`}
        </div>
        <div>
          <label htmlFor="issuer-secret">Signing secret</label>
          <input id="issuer-secret" value=${issuerSecret} autoComplete="off" spellCheck="false"
                 onChange=${(e) => setIssuerSecret(e.target.value)} />
        </div>
        <div>
          <label>Token sent to the API</label>
          <${ColouredToken} token=${token} />
        </div>
      </div>

      <div className="card">
        <h3>2. API Verifies</h3>
        <div>
          <label htmlFor="incoming">Incoming token (edit it to tamper)</label>
          <textarea id="incoming" rows="4" spellCheck="false"
                    value=${token} onChange=${(e) => setToken(e.target.value)} />
        </div>
        <div>
          <label htmlFor="receiver-secret">API’s secret</label>
          <input id="receiver-secret" value=${receiverSecret} autoComplete="off" spellCheck="false"
                 onChange=${(e) => setReceiverSecret(e.target.value)} />
        </div>
        <div className="row">
          <button onClick=${forgeAdmin}>Forge Admin Role</button>
          <button onClick=${() => setReceiverSecret('guess123')}>Use Wrong Secret</button>
          <button className="ghost" onClick=${reset}>Reset</button>
        </div>

        ${result?.error
          ? html`<div className="status c-red"><span className="mark" aria-hidden="true">!</span>
                   <span>Can’t read token<small>${result.error}</small></span></div>`
          : result && html`
            <div className=${`status ${accepted ? 'c-green' : 'c-red'}`} aria-live="polite"
                 key=${accepted ? 'yes' : 'no'}>
              <span className="mark" aria-hidden="true">${accepted ? '✓' : '✕'}</span>
              <span>${accepted ? 'Accepted' : 'Rejected'}
                <small>${accepted ? 'Every check passed.' : `Failed: ${firstFailure.label}`}</small>
              </span>
            </div>
            <ul className="checks">
              ${checks.map((c) => html`
                <li key=${c.label}>
                  <span className=${c.ok ? 'ok' : 'bad'} aria-hidden="true">${c.ok ? '✓' : '✕'}</span>
                  <span><span className="sr-only">${c.ok ? 'Pass: ' : 'Fail: '}</span>${c.label}</span>
                </li>`)}
            </ul>
            <div>
              <label>Decoded payload (anyone can read this)</label>
              <pre className="json">${JSON.stringify(result.payload, null, 2)}</pre>
            </div>
          `}
      </div>
    </div>
  `;
}
