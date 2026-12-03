/**
 * Sign-and-verify playground with real HS256 tokens.
 * Left: the issuer (an auth server) signs claims.
 * Right: the receiver (an API) decodes the token and runs the checks a real API should.
 */
import { useEffect, useId, useState } from 'react';
import {
  decodeJsonObject,
  encodeJson,
  inspectHs256,
  nowSeconds,
  signHs256,
  type Inspection,
  type JwtPayload,
} from '../../lib/jwt';

const SECRET = 'correct-horse-battery-staple';
const WRONG_SECRET = 'guess123';
const LIFETIME_SECONDS = 15 * 60;

function starterClaims(): string {
  const now = nowSeconds();
  const claims: JwtPayload = { sub: 'user_42', name: 'Ana Lim', role: 'reader', iat: now, exp: now + LIFETIME_SECONDS };
  return JSON.stringify(claims, null, 2);
}

interface Check {
  label: string;
  ok: boolean;
}

/** The checks an API runs, in order. */
function runChecks(inspection: Extract<Inspection, { ok: true }>): Check[] {
  const now = nowSeconds();
  const { header, payload, signatureValid } = inspection;
  const exp = typeof payload.exp === 'number' ? payload.exp : undefined;
  const nbf = typeof payload.nbf === 'number' ? payload.nbf : undefined;
  return [
    { label: 'Algorithm is on the allowlist (HS256)', ok: header.alg === 'HS256' },
    { label: 'Signature matches', ok: signatureValid },
    {
      label: exp ? `Not expired (expires ${new Date(exp * 1000).toLocaleTimeString()})` : 'Has an expiry (exp)',
      ok: exp !== undefined && exp > now,
    },
    { label: 'Already valid (nbf)', ok: nbf === undefined || nbf <= now },
  ];
}

function ColouredToken({ token }: { token: string }) {
  const [header = '', payload = '', signature = ''] = token.split('.');
  return (
    <div className="out-token">
      <span className="h">{header}</span>.<span className="p">{payload}</span>.<span className="s">{signature}</span>
    </div>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <span className={ok ? 'ok' : 'bad'} aria-hidden="true">
      {ok ? '✓' : '✕'}
    </span>
  );
}

export function JwtPlayground() {
  const id = useId();

  // Issuer
  const [claimsText, setClaimsText] = useState(starterClaims);
  const [issuerSecret, setIssuerSecret] = useState(SECRET);

  // Receiver
  const [token, setToken] = useState('');
  const [receiverSecret, setReceiverSecret] = useState(SECRET);
  const [inspection, setInspection] = useState<Inspection | null>(null);

  // Parsing is derived from the text, so it needs no state of its own.
  let claims: JwtPayload | null = null;
  try {
    const parsed: unknown = JSON.parse(claimsText);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) claims = parsed as JwtPayload;
  } catch {
    claims = null;
  }
  const claimsKey = claims ? JSON.stringify(claims) : null;

  // Re-sign whenever the issuer changes the claims or secret.
  useEffect(() => {
    if (claimsKey === null) return undefined;
    let cancelled = false;
    void signHs256(JSON.parse(claimsKey) as JwtPayload, issuerSecret).then((signed) => {
      if (!cancelled) setToken(signed);
    });
    return () => {
      cancelled = true;
    };
  }, [claimsKey, issuerSecret]);

  // Re-verify whenever the token or the receiver's secret changes.
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    void inspectHs256(token, receiverSecret).then((result) => {
      if (!cancelled) setInspection(result);
    });
    return () => {
      cancelled = true;
    };
  }, [token, receiverSecret]);

  /** The attacker's move: change the payload, keep the old signature. */
  function forgeAdmin() {
    const [header, payload, signature] = token.split('.');
    if (header === undefined || payload === undefined || signature === undefined) return;
    try {
      const forged = { ...decodeJsonObject(payload), role: 'admin' };
      setToken(`${header}.${encodeJson(forged)}.${signature}`);
    } catch {
      // Token was already malformed; leave it as it is.
    }
  }

  function reset() {
    setClaimsText(starterClaims());
    setIssuerSecret(SECRET);
    setReceiverSecret(SECRET);
  }

  const checks = inspection?.ok ? runChecks(inspection) : [];
  const accepted = checks.length > 0 && checks.every((c) => c.ok);
  const firstFailure = checks.find((c) => !c.ok);

  return (
    <div className="play">
      <div className="card">
        <h3>1. Issuer Signs</h3>
        <div>
          <label htmlFor={`${id}-claims`}>Claims (payload)</label>
          <textarea
            id={`${id}-claims`}
            rows={8}
            spellCheck={false}
            value={claimsText}
            aria-invalid={claims === null}
            aria-describedby={claims === null ? `${id}-claims-error` : undefined}
            onChange={(e) => setClaimsText(e.target.value)}
          />
          {claims === null && (
            <p className="error" id={`${id}-claims-error`}>
              Enter a JSON object, such as {'{ "sub": "user_42" }'}.
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${id}-issuer-secret`}>Signing secret</label>
          <input
            id={`${id}-issuer-secret`}
            value={issuerSecret}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setIssuerSecret(e.target.value)}
          />
        </div>
        <div>
          <span className="field-label">Token sent to the API</span>
          <ColouredToken token={token} />
        </div>
      </div>

      <div className="card">
        <h3>2. API Verifies</h3>
        <div>
          <label htmlFor={`${id}-incoming`}>Incoming token (edit it to tamper)</label>
          <textarea
            id={`${id}-incoming`}
            rows={4}
            spellCheck={false}
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor={`${id}-receiver-secret`}>API’s secret</label>
          <input
            id={`${id}-receiver-secret`}
            value={receiverSecret}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setReceiverSecret(e.target.value)}
          />
        </div>
        <div className="row">
          <button type="button" onClick={forgeAdmin}>
            Forge Admin Role
          </button>
          <button type="button" onClick={() => setReceiverSecret(WRONG_SECRET)}>
            Use Wrong Secret
          </button>
          <button type="button" className="ghost" onClick={reset}>
            Reset
          </button>
        </div>

        <div aria-live="polite">
          {inspection && !inspection.ok && (
            <div className="status c-red">
              <span className="mark" aria-hidden="true">
                !
              </span>
              <span>
                Can’t Read Token<small>{inspection.error}</small>
              </span>
            </div>
          )}
          {inspection?.ok && (
            <div className={`status ${accepted ? 'c-green' : 'c-red'}`} key={accepted ? 'accepted' : 'rejected'}>
              <span className="mark" aria-hidden="true">
                {accepted ? '✓' : '✕'}
              </span>
              <span>
                {accepted ? 'Accepted' : 'Rejected'}
                <small>{accepted ? 'Every check passed.' : `Failed: ${firstFailure?.label ?? ''}`}</small>
              </span>
            </div>
          )}
        </div>

        {inspection?.ok && (
          <>
            <ul className="checks">
              {checks.map((check) => (
                <li key={check.label}>
                  <Mark ok={check.ok} />
                  <span>
                    <span className="sr-only">{check.ok ? 'Pass: ' : 'Fail: '}</span>
                    {check.label}
                  </span>
                </li>
              ))}
            </ul>
            <div>
              <span className="field-label">Decoded payload (anyone can read this)</span>
              <pre className="json" tabIndex={0}>
                {JSON.stringify(inspection.payload, null, 2)}
              </pre>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
