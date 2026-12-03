/**
 * The page's signature picture: a real token, coloured by part.
 * It steps through the parts on its own until the reader picks one,
 * and never moves when Reduce Motion is on.
 */
import { useEffect, useState } from 'react';
import { encodeJson } from '../../lib/jwt';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Colour = 'pink' | 'sky' | 'purple' | 'orange' | 'yellow' | 'green';

interface TokenPart {
  name: string;
  colour: Colour;
  /** The base64url text of this part. */
  text: string;
  /** What the part decodes to, or what it is. */
  decoded: string;
  about: string;
}

type Format = 'jws' | 'jwe';

// A real HS256 token (secret: "correct-horse-battery-staple").
const SIGNED = {
  header: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
  payload:
    'eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFuYSBMaW0iLCJyb2xlIjoicmVhZGVyIiwiaWF0IjoxNzY0NzIwMDAwLCJleHAiOjE3NjQ3MjA5MDB9',
  signature: '4AgrHOrNkYy1gT7rqiu-Nf1SJ5-EiN3GMWRiLpNXHcY',
};

const JWE_HEADER = { alg: 'RSA-OAEP-256', enc: 'A256GCM', kid: 'bob-key-1' };

const PARTS: Record<Format, readonly TokenPart[]> = {
  jws: [
    {
      name: 'Header',
      colour: 'pink',
      text: SIGNED.header,
      decoded: '{ "alg": "HS256", "typ": "JWT" }',
      about: 'Which algorithm signed it. Readable by anyone.',
    },
    {
      name: 'Payload',
      colour: 'sky',
      text: SIGNED.payload,
      decoded: '{ "sub": "user_42", "name": "Ana Lim", "role": "reader", "iat": 1764720000, "exp": 1764720900 }',
      about: 'The claims. Only base64url-encoded, so anyone can read them.',
    },
    {
      name: 'Signature',
      colour: 'purple',
      text: SIGNED.signature,
      decoded: 'HMAC-SHA256( header + "." + payload, secret )',
      about: 'Proves the first two parts were not changed, and who made them.',
    },
  ],
  jwe: [
    {
      name: 'Header',
      colour: 'pink',
      text: encodeJson(JWE_HEADER),
      decoded: JSON.stringify(JWE_HEADER),
      about: 'How the key and the payload were locked. Still readable.',
    },
    {
      name: 'Encrypted Key',
      colour: 'orange',
      text: 'OKOawDo13gRp2ojaHV7LFpZcgV7T6DVZKTyKOMTYUmKoTCVJRgckCL9kiMT03JGeipsEdY3mx_etLbbWSrFr05kLzcSr4qKAq7YN7e9jwQRb23nfa6c9d-StnImGyFDbSv04uVuxIp5Zms1gNxKKK2Da14B8S4rzVRltdYwam_lDp5XnZAYpQdb76FdIKLaVmqgfwX7XWRxv2322i-vDxRfqNzo_tETKzpVLzfiwQyeyPGLBIO56YJ7eObdv0je81860ppamavo35UgoRdbYaBcoh9QcfylQr66oc6vFWXRcZ_ZT2LawVCWTIy3brGPi6UklfCpIMfIjf7iGdXKHzg',
      decoded: 'a random one-time content key, locked with Bob’s public key',
      about: 'Only Bob’s private key can unlock it.',
    },
    {
      name: 'IV',
      colour: 'yellow',
      text: '48V1_ALb6US04U3b',
      decoded: '12 random bytes, used once',
      about: 'Makes the same payload encrypt differently every time.',
    },
    {
      name: 'Ciphertext',
      colour: 'sky',
      text: '5eym8TW_c8SuK0ltJ3rpYIzOeDQz7TALvtu6UG9oMo4vpzs9tX_EFShS8iB7j6jiSdiwkIr3ajwQzaBtQD_A',
      decoded: 'the payload, scrambled with AES-GCM',
      about: 'Gibberish to everyone except Bob.',
    },
    {
      name: 'Auth Tag',
      colour: 'green',
      text: 'XFBoMYUZodetZdvTiFvSkQ',
      decoded: '16 bytes from AES-GCM',
      about: 'A tamper seal over the header and ciphertext.',
    },
  ],
};

const FORMATS: readonly SegmentOption<Format>[] = [
  { value: 'jws', label: 'Signed (JWS)' },
  { value: 'jwe', label: 'Encrypted (JWE)' },
];

const STEP_MS = 2600;

export function TokenAnatomy() {
  const [format, setFormat] = useState<Format>('jws');
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const parts = PARTS[format];
  const current = parts[active] ?? parts[0];

  // Step through the parts until the reader takes over.
  useEffect(() => {
    if (!autoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setActive((i) => (i + 1) % parts.length), STEP_MS);
    return () => clearInterval(timer);
  }, [autoplay, parts.length]);

  function choose(index: number) {
    setAutoplay(false);
    setActive(index);
  }

  function changeFormat(next: Format) {
    setFormat(next);
    setActive(0);
  }

  if (!current) return null;

  return (
    <div className="anatomy">
      <SegmentedControl label="Token format" options={FORMATS} value={format} onChange={changeFormat} />

      <p className="token" aria-hidden="true">
        {parts.map((part, i) => (
          <span key={`${format}-${part.name}`}>
            {i > 0 && <span className="dot">.</span>}
            <span className={`seg c-${part.colour}${i === active ? ' lit' : ''}`} onClick={() => choose(i)}>
              {part.text}
            </span>
          </span>
        ))}
      </p>

      <div className="part-legend" role="group" aria-label="Token parts">
        {parts.map((part, i) => (
          <button
            key={part.name}
            type="button"
            aria-pressed={i === active}
            className={`chip c-${part.colour}${i === active ? ' on' : ''}`}
            onClick={() => choose(i)}
          >
            {part.name}
          </button>
        ))}
      </div>

      <div className={`part-card c-${current.colour}`} key={`${format}-${active}`}
           aria-live={autoplay ? 'off' : 'polite'}>
        <div className="part-name">
          {active + 1}. {current.name}
        </div>
        <code className="part-decoded">{current.decoded}</code>
        <p>{current.about}</p>
      </div>
    </div>
  );
}
