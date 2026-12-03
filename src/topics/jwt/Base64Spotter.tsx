/**
 * "Spot it": type any text and see its base64url form.
 * JSON that starts with {" always encodes to eyJ…, which is how you recognise JWT parts by eye.
 */
import { useId, useState } from 'react';
import { bytesToBase64Url } from '../../lib/jwt';

const PRESETS = [
  { label: 'Header', text: '{"alg":"HS256","typ":"JWT"}' },
  { label: 'Payload', text: '{"sub":"user_42"}' },
  { label: 'With a Space', text: '{ "alg":"HS256" }' },
  { label: 'Plain Text', text: 'hello' },
] as const;

const toBase64Url = (text: string): string => bytesToBase64Url(new TextEncoder().encode(text));

export function Base64Spotter() {
  const id = useId();
  const [text, setText] = useState<string>(PRESETS[0].text);
  const encoded = toBase64Url(text);
  const looksLikeJson = encoded.startsWith('eyJ');

  return (
    <div className="card spotter">
      <div className="row">
        {PRESETS.map((preset) => (
          <button
            type="button"
            key={preset.label}
            className="small"
            aria-pressed={text === preset.text}
            onClick={() => setText(preset.text)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor={id}>Text</label>
        <input id={id} value={text} spellCheck={false} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      </div>

      <div className="b64-arrow" aria-hidden="true">
        ↓ base64url
      </div>

      <p className="b64-out" aria-live="polite">
        <span className={`b64-prefix ${looksLikeJson ? 'yes' : 'no'}`} key={encoded.slice(0, 3)}>
          {encoded.slice(0, 3)}
        </span>
        {encoded.slice(3)}
      </p>

      <p className={`outcome ${looksLikeJson ? 'c-green' : 'c-gray'}`}>
        {looksLikeJson ? 'Starts with eyJ: this decodes to JSON beginning with {"' : 'No eyJ: not JSON that starts with {"'}
      </p>
    </div>
  );
}
