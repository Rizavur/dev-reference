/**
 * Configure a cross-origin request and the API's CORS headers, then watch what the browser does:
 * whether it preflights, whether the server runs the request, and whether the page can read the answer.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { decide, type AllowOrigin, type ContentType, type CorsRequest, type CorsServer, type Method } from './cors';

const METHODS: readonly SegmentOption<Method>[] = (['GET', 'POST', 'PUT', 'DELETE'] as const).map((m) => ({ value: m, label: m }));
const CONTENT_TYPES: readonly SegmentOption<ContentType>[] = [
  { value: 'text/plain', label: 'text/plain' },
  { value: 'application/json', label: 'JSON' },
];
const ORIGINS: readonly SegmentOption<AllowOrigin>[] = [
  { value: 'missing', label: 'Not Sent' },
  { value: '*', label: '*' },
  { value: 'exact', label: 'app.example.com' },
];

type MethodsPreset = 'basic' | 'all';
const METHOD_PRESETS: Record<MethodsPreset, readonly Method[]> = {
  basic: ['GET', 'POST'],
  all: ['GET', 'POST', 'PUT', 'DELETE'],
};

const PRESETS: readonly { label: string; request: CorsRequest; server: CorsServer }[] = [
  {
    label: 'Works',
    request: { method: 'POST', contentType: 'application/json', authorization: true, credentials: false },
    server: { allowOrigin: 'exact', allowMethods: METHOD_PRESETS.all, allowHeaders: ['Content-Type', 'Authorization'], allowCredentials: false },
  },
  {
    label: 'Classic Error',
    request: { method: 'GET', contentType: 'text/plain', authorization: false, credentials: false },
    server: { allowOrigin: 'missing', allowMethods: METHOD_PRESETS.basic, allowHeaders: [], allowCredentials: false },
  },
  {
    label: 'Cookies + *',
    request: { method: 'GET', contentType: 'text/plain', authorization: false, credentials: true },
    server: { allowOrigin: '*', allowMethods: METHOD_PRESETS.basic, allowHeaders: [], allowCredentials: true },
  },
  {
    label: 'JSON Blocked',
    request: { method: 'POST', contentType: 'application/json', authorization: false, credentials: false },
    server: { allowOrigin: 'exact', allowMethods: METHOD_PRESETS.basic, allowHeaders: [], allowCredentials: false },
  },
];

interface Toggle {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Switch({ label, checked, onChange }: Toggle) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function CorsSimulator() {
  const [request, setRequest] = useState<CorsRequest>(PRESETS[0]!.request);
  const [server, setServer] = useState<CorsServer>(PRESETS[0]!.server);
  const result = decide(request, server);

  const updateRequest = (patch: Partial<CorsRequest>) => setRequest((r) => ({ ...r, ...patch }));
  const updateServer = (patch: Partial<CorsServer>) => setServer((s) => ({ ...s, ...patch }));
  const allowsHeaders = server.allowHeaders.length > 0;
  const allowsAllMethods = server.allowMethods.length === METHOD_PRESETS.all.length;

  // The story of what happens, one line per event.
  const events: { text: string; tone: 'gray' | 'green' | 'red' | 'orange' }[] = [];
  if (result.preflight) {
    events.push({ text: `Browser asks first: OPTIONS (may I send ${request.method}${result.requestedHeaders.length ? ` with ${result.requestedHeaders.join(', ')}` : ''}?)`, tone: 'gray' });
    events.push(
      result.preflightOk
        ? { text: 'API answers the preflight: yes', tone: 'green' }
        : { text: 'API’s answer doesn’t allow it. The real request is never sent.', tone: 'red' },
    );
  } else {
    events.push({ text: 'Simple request: no preflight, sent straight away', tone: 'gray' });
  }
  if (result.serverRan) {
    events.push({ text: `API runs the ${request.method} and replies`, tone: result.readable ? 'green' : 'orange' });
    events.push(
      result.readable
        ? { text: 'Browser hands the response to your JavaScript', tone: 'green' }
        : { text: 'Browser hides the response from your JavaScript, but the API already ran it', tone: 'red' },
    );
  }

  const configKey = JSON.stringify([request, server]);

  return (
    <div className="cors-sim">
      <div className="row">
        {PRESETS.map((preset) => (
          <button
            type="button"
            className="small"
            key={preset.label}
            onClick={() => {
              setRequest(preset.request);
              setServer(preset.server);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="compare">
        <div className="card config">
          <h3>Page on app.example.com Sends</h3>
          <SegmentedControl label="Method" options={METHODS} value={request.method} onChange={(method) => updateRequest({ method })} />
          {(request.method === 'POST' || request.method === 'PUT') && (
            <SegmentedControl
              label="Content-Type"
              options={CONTENT_TYPES}
              value={request.contentType}
              onChange={(contentType) => updateRequest({ contentType })}
            />
          )}
          <Switch label="Authorization header" checked={request.authorization} onChange={(authorization) => updateRequest({ authorization })} />
          <Switch label="Cookies (credentials: include)" checked={request.credentials} onChange={(credentials) => updateRequest({ credentials })} />
        </div>

        <div className="card config">
          <h3>api.other.com Replies With</h3>
          <span className="field-label">Access-Control-Allow-Origin</span>
          <SegmentedControl label="Access-Control-Allow-Origin" options={ORIGINS} value={server.allowOrigin} onChange={(allowOrigin) => updateServer({ allowOrigin })} />
          <Switch
            label="Allow-Methods includes PUT, DELETE"
            checked={allowsAllMethods}
            onChange={(on) => updateServer({ allowMethods: on ? METHOD_PRESETS.all : METHOD_PRESETS.basic })}
          />
          <Switch
            label="Allow-Headers: Content-Type, Authorization"
            checked={allowsHeaders}
            onChange={(on) => updateServer({ allowHeaders: on ? ['Content-Type', 'Authorization'] : [] })}
          />
          <Switch label="Allow-Credentials: true" checked={server.allowCredentials} onChange={(allowCredentials) => updateServer({ allowCredentials })} />
        </div>
      </div>

      <div className="card">
        <h3>What Happens</h3>
        <ol className="events" key={configKey} aria-live="polite">
          {events.map((event, i) => (
            <li key={event.text} className={`c-${event.tone}`} style={{ animationDelay: `${i * 280}ms` }}>
              {event.text}
            </li>
          ))}
        </ol>
        {result.error && (
          <div className="console-error" key={`err-${configKey}`}>
            <code>Access to fetch at 'https://api.other.com' from origin 'https://app.example.com' has been blocked by CORS policy: {result.error}</code>
            <p className="attack-fix">
              <span aria-hidden="true">→ </span>
              {result.fix}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
