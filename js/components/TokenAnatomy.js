// The hero picture: a real token, split into its coloured parts.
// It walks through the parts on its own until the reader taps one.

import { html, useState, useEffect } from '../lib/react.js';
import { encodeJson } from '../lib/encoding.js';

// A real HS256 token (secret: "correct-horse-battery-staple").
const SIGNED_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' +
  '.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFuYSBMaW0iLCJyb2xlIjoicmVhZGVyIiwiaWF0IjoxNzY0NzIwMDAwLCJleHAiOjE3NjQ3MjA5MDB9' +
  '.4AgrHOrNkYy1gT7rqiu-Nf1SJ5-EiN3GMWRiLpNXHcY';

const JWE_HEADER = { alg: 'RSA-OAEP-256', enc: 'A256GCM', kid: 'bob-key-1' };

// Each format is a list of parts: what the bytes are and what they mean.
const FORMATS = {
  jws: {
    label: 'Signed (JWS)',
    parts: [
      {
        name: 'Header',
        color: 'pink',
        text: SIGNED_TOKEN.split('.')[0],
        decoded: '{ "alg": "HS256", "typ": "JWT" }',
        about: 'Which algorithm signed it. Readable by anyone.',
      },
      {
        name: 'Payload',
        color: 'sky',
        text: SIGNED_TOKEN.split('.')[1],
        decoded: '{ "sub": "user_42", "name": "Ana Lim", "role": "reader", "iat": 1764720000, "exp": 1764720900 }',
        about: 'The claims. Only base64url-encoded, so anyone can read them.',
      },
      {
        name: 'Signature',
        color: 'purple',
        text: SIGNED_TOKEN.split('.')[2],
        decoded: 'HMAC-SHA256( header + "." + payload, secret )',
        about: 'Proves the first two parts were not changed and who made them.',
      },
    ],
  },
  jwe: {
    label: 'Encrypted (JWE)',
    parts: [
      {
        name: 'Header',
        color: 'pink',
        text: encodeJson(JWE_HEADER),
        decoded: JSON.stringify(JWE_HEADER),
        about: 'How the key and the payload were locked. Still readable.',
      },
      {
        name: 'Encrypted Key',
        color: 'orange',
        text: 'OKOawDo13gRp2ojaHV7LFpZcgV7T6DVZKTyKOMTYUmKoTCVJRgckCL9kiMT03JGeipsEdY3mx_etLbbWSrFr05kLzcSr4qKAq7YN7e9jwQRb23nfa6c9d-StnImGyFDbSv04uVuxIp5Zms1gNxKKK2Da14B8S4rzVRltdYwam_lDp5XnZAYpQdb76FdIKLaVmqgfwX7XWRxv2322i-vDxRfqNzo_tETKzpVLzfiwQyeyPGLBIO56YJ7eObdv0je81860ppamavo35UgoRdbYaBcoh9QcfylQr66oc6vFWXRcZ_ZT2LawVCWTIy3brGPi6UklfCpIMfIjf7iGdXKHzg',
        decoded: 'a random one-time content key, locked with Bob’s public key',
        about: 'Only Bob’s private key can unlock it.',
      },
      {
        name: 'IV',
        color: 'yellow',
        text: '48V1_ALb6US04U3b',
        decoded: '12 random bytes, used once',
        about: 'Makes the same payload encrypt differently every time.',
      },
      {
        name: 'Ciphertext',
        color: 'sky',
        text: '5eym8TW_c8SuK0ltJ3rpYIzOeDQz7TALvtu6UG9oMo4vpzs9tX_EFShS8iB7j6jiSdiwkIr3ajwQzaBtQD_A',
        decoded: 'the payload, scrambled with AES-GCM',
        about: 'Gibberish to everyone except Bob.',
      },
      {
        name: 'Auth Tag',
        color: 'green',
        text: 'XFBoMYUZodetZdvTiFvSkQ',
        decoded: '16 bytes from AES-GCM',
        about: 'A tamper seal over the header and ciphertext.',
      },
    ],
  },
};

export function TokenAnatomy() {
  const [format, setFormat] = useState('jws');
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const parts = FORMATS[format].parts;

  // Walk through the parts every few seconds until the reader takes over.
  useEffect(() => {
    if (!autoplay) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;
    const timer = setInterval(() => setActive((i) => (i + 1) % parts.length), 2600);
    return () => clearInterval(timer);
  }, [autoplay, parts.length]);

  function choose(index) {
    setAutoplay(false);
    setActive(index);
  }

  function switchFormat(next) {
    setFormat(next);
    setActive(0);
  }

  const current = parts[active];

  return html`
    <div className="anatomy">
      <div className="segmented" role="tablist" aria-label="Token format">
        ${Object.entries(FORMATS).map(
          ([key, f]) => html`
            <button key=${key} role="tab" aria-selected=${format === key}
                    className=${format === key ? 'on' : ''}
                    onClick=${() => switchFormat(key)}>${f.label}</button>
          `,
        )}
      </div>

      <p className="token" aria-label="Token, coloured by part">
        ${parts.map(
          (part, i) => html`
            <span key=${format + i}>
              ${i > 0 && html`<span className="dot">.</span>`}
              <button className=${`seg c-${part.color} ${i === active ? 'lit' : ''}`}
                      onClick=${() => choose(i)}
                      aria-label=${part.name}>${part.text}</button>
            </span>
          `,
        )}
      </p>

      <div className="part-legend">
        ${parts.map(
          (part, i) => html`
            <button key=${part.name} onClick=${() => choose(i)}
                    className=${`chip c-${part.color} ${i === active ? 'on' : ''}`}>
              ${part.name}
            </button>
          `,
        )}
      </div>

      <div className=${`part-card c-${current.color}`} key=${format + active}>
        <div className="part-name">${active + 1}. ${current.name}</div>
        <code className="part-decoded">${current.decoded}</code>
        <p>${current.about}</p>
      </div>
    </div>
  `;
}
