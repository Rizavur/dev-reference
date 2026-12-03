/**
 * Access and refresh tokens as a festival wristband and a box-office ticket.
 * Time runs at one simulated minute per second once the reader starts.
 * The key lesson: logging out cannot take back an access token that is already out there.
 */
import { useEffect, useState } from 'react';

const ACCESS_LIFETIME_MIN = 15;
const TICK_MS = 1000;
const MAX_LOG = 4;

type Tone = 'good' | 'bad' | 'warn';

interface LogEntry {
  id: number;
  tone: Tone;
  text: string;
}

interface State {
  running: boolean;
  /** Simulated minutes since the start. */
  now: number;
  accessExpiresAt: number;
  refreshGeneration: number;
  refreshRevoked: boolean;
  log: LogEntry[];
}

const initialState = (): State => ({
  running: false,
  now: 0,
  accessExpiresAt: ACCESS_LIFETIME_MIN,
  refreshGeneration: 1,
  refreshRevoked: false,
  log: [],
});

let nextLogId = 0;
function addLog(state: State, tone: Tone, text: string): State {
  return { ...state, log: [{ id: nextLogId++, tone, text }, ...state.log].slice(0, MAX_LOG) };
}

export function TokenLifecycle() {
  const [state, setState] = useState(initialState);
  const minutesLeft = Math.max(0, state.accessExpiresAt - state.now);
  const percentLeft = (minutesLeft / ACCESS_LIFETIME_MIN) * 100;
  const accessValid = minutesLeft > 0;

  // The clock runs once the reader has pressed something.
  useEffect(() => {
    if (!state.running) return undefined;
    const timer = setInterval(() => setState((s) => ({ ...s, now: s.now + 1 })), TICK_MS);
    return () => clearInterval(timer);
  }, [state.running]);

  const act = (update: (s: State) => State) => setState((s) => update({ ...s, running: true }));

  const callApi = () =>
    act((s) =>
      s.accessExpiresAt > s.now
        ? addLog(s, 'good', '200 OK. The API checked the wristband itself; no database lookup.')
        : addLog(s, 'bad', '401 Expired. Time to swap the ticket for a new wristband.'),
    );

  const refresh = () =>
    act((s) =>
      s.refreshRevoked
        ? addLog(s, 'bad', 'Refused. That ticket was cancelled: sign in again.')
        : addLog(
            { ...s, accessExpiresAt: s.now + ACCESS_LIFETIME_MIN, refreshGeneration: s.refreshGeneration + 1 },
            'good',
            `New wristband issued. Ticket swapped for #${s.refreshGeneration + 1}; #${s.refreshGeneration} is now void.`,
          ),
    );

  const logOut = () =>
    act((s) =>
      addLog(
        { ...s, refreshRevoked: true },
        'warn',
        s.accessExpiresAt > s.now
          ? `Ticket cancelled. But the wristband still works for ${s.accessExpiresAt - s.now} more min!`
          : 'Ticket cancelled.',
      ),
    );

  const skipAhead = () => act((s) => ({ ...s, now: s.now + 5 }));

  const meterTone = percentLeft > 50 ? 'c-green' : percentLeft > 20 ? 'c-orange' : 'c-red';

  return (
    <div className="card lifecycle">
      <div className="tokens-pair">
        <div className="token-tile">
          <span className="tile-kicker">Access Token</span>
          <b>The wristband</b>
          <div
            className={`meter ${meterTone}`}
            role="meter"
            aria-label="Access token time left"
            aria-valuemin={0}
            aria-valuemax={ACCESS_LIFETIME_MIN}
            aria-valuenow={minutesLeft}
          >
            <span style={{ width: `${percentLeft}%` }} />
          </div>
          <small>{accessValid ? `${minutesLeft} min left · checked by every API` : 'Expired'}</small>
        </div>
        <div className={`token-tile ${state.refreshRevoked ? 'void' : ''}`}>
          <span className="tile-kicker">Refresh Token</span>
          <b>The box-office ticket</b>
          <span className="ticket-no" key={state.refreshGeneration}>
            #{state.refreshGeneration}
          </span>
          <small>{state.refreshRevoked ? 'Cancelled by the server' : 'Days long · only the auth server sees it'}</small>
        </div>
      </div>

      <div className="row">
        <button type="button" className="prominent" onClick={callApi}>
          Call the API
        </button>
        <button type="button" onClick={refresh}>
          Refresh
        </button>
        <button type="button" onClick={logOut}>
          Log Out
        </button>
        <button type="button" onClick={skipAhead}>
          Skip 5 Min
        </button>
        <button type="button" className="ghost" onClick={() => setState(initialState())}>
          Reset
        </button>
      </div>

      <ul className="event-log" aria-live="polite">
        {state.log.length === 0 && <li className="hint">Press a button. The clock starts on your first press.</li>}
        {state.log.map((entry) => (
          <li key={entry.id} className={`c-${entry.tone === 'good' ? 'green' : entry.tone === 'bad' ? 'red' : 'orange'}`}>
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
