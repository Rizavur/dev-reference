/**
 * Topic: JWT, JWS and JWE.
 * Each section's Content is a small component; the data at the bottom ties them together.
 */
import { Analogy, Callout, CodeBlock, DataTable, Glossary, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { Base64Spotter } from './Base64Spotter';
import { EnvelopeCompare } from './EnvelopeCompare';
import { JweLockbox } from './JweLockbox';
import { JwtPlayground } from './JwtPlayground';
import { SignatureAvalanche } from './SignatureAvalanche';
import { SigningModels } from './SigningModels';
import { TokenAnatomy } from './TokenAnatomy';
import { TokenLifecycle } from './TokenLifecycle';
import { ValidationGates } from './ValidationGates';

function Family() {
  return (
    <>
      <Analogy>A JWS is a postcard with a wax seal. A JWE is a locked box.</Analogy>
      <EnvelopeCompare />
      <DataTable
        head={['', 'Signed (JWS)', 'Encrypted (JWE)']}
        rows={[
          ['Strangers can read it', '✓ Yes', '✕ No'],
          ['Changes are detected', '✓ Yes', '✓ Yes'],
          ['Parts', '3', '5'],
          ['Used for', 'Login and API access tokens', 'Tokens carrying private data'],
        ]}
      />
      <Glossary
        items={[
          ['JWT', 'The claims inside, like “user 42, reader”.'],
          ['JWS / JWE', 'The signed or encrypted envelope around them.'],
          ['JWK / JWKS', 'A key as JSON, and a published set of them.'],
          ['JWA', 'Algorithm names, like HS256 or A256GCM.'],
        ]}
      />
    </>
  );
}

function Anatomy() {
  return (
    <>
      <Analogy>Base64 is a costume, not a lock. Anyone can take it off.</Analogy>
      <TokenAnatomy />
      <h3>Spot It by Eye</h3>
      <p className="muted">
        JSON starts with <code>{'{"'}</code>, which always encodes to <code>eyJ</code>. That’s how you recognise
        the readable parts.
      </p>
      <Base64Spotter />
    </>
  );
}

function Playground() {
  return (
    <>
      <Analogy>The signature is a fingerprint of the exact content. Change one letter, get a new fingerprint.</Analogy>
      <SignatureAvalanche />
      <h3>Sign It, Then Try to Cheat</h3>
      <JwtPlayground />
    </>
  );
}

function Claims() {
  return (
    <>
      <Analogy>Claims are the fields on a boarding pass: who, for which flight, valid until when.</Analogy>
      <DataTable
        head={['Claim', 'Stands For', 'Boarding Pass', 'Means']}
        rows={[
          [<code>iss</code>, 'Issuer', 'Airline', 'Who issued it'],
          [<code>sub</code>, 'Subject', 'Passenger', 'Who it’s about'],
          [<code>aud</code>, 'Audience', 'Flight number', 'Which service it’s for'],
          [<code>exp</code>, 'Expiration time', 'Boarding closes', 'Expiry time (Unix seconds)'],
          [<code>nbf</code>, 'Not before', 'Boarding opens', 'Not valid before'],
          [<code>iat</code>, 'Issued at', 'Printed at', 'Issue time'],
          [<code>jti</code>, 'JWT ID', 'Ticket number', 'Unique ID, for revoking one token'],
        ]}
      />
      <p className="muted">
        Names are three letters to keep tokens small (RFC 7519). Times are Unix <b>seconds</b>, not the milliseconds{' '}
        <code>Date.now()</code> returns: use <code>Math.floor(Date.now() / 1000)</code>.
      </p>
      <Callout tone="warn" title="Everyone Can Read Them">
        <p>Keep custom claims small and never secret.</p>
      </Callout>
    </>
  );
}

function Signing() {
  return (
    <>
      <SigningModels />
      <Callout title="Which to Pick">
        <p>
          One service: <strong>HS256</strong>. Several services: <strong>ES256</strong> or <strong>EdDSA</strong>{' '}
          (<strong>RS256</strong> for widest support).
        </p>
      </Callout>
    </>
  );
}

function Encryption() {
  return (
    <>
      <Analogy>
        Lock the letter in a box with a brand-new padlock, then post that padlock’s key in a box only Bob can open.
      </Analogy>
      <JweLockbox />
      <Glossary
        items={[
          ['kid', 'Which of Bob’s keys to use.'],
          ['IV / nonce', 'Random bytes used once, so the same letter never looks the same twice.'],
          ['OAEP', 'Safe padding for RSA. Use RSA-OAEP-256, never RSA1_5.'],
          ['GCM', 'AES mode that encrypts and adds a tamper seal in one go.'],
          ['Auth tag', 'The tamper seal. One changed byte and it fails.'],
          ['epk', 'Sender’s throwaway public key, in ECDH modes.'],
          ['dir', 'Both sides already share the key. Nothing to wrap.'],
        ]}
      />
      <DataTable
        head={['Header Field', 'Good Choice', 'Avoid']}
        rows={[
          [<code>alg</code>, 'RSA-OAEP-256, ECDH-ES+A256KW, dir', 'RSA1_5'],
          [<code>enc</code>, 'A256GCM', '—'],
        ]}
      />
    </>
  );
}

function Nested() {
  return (
    <>
      <Analogy>Sign the letter, then lock it in the box. Bob opens the box, then checks the signature.</Analogy>
      <p className="muted">
        Encryption alone doesn’t prove who sent it: anyone can lock a box with Bob’s public padlock. Set{' '}
        <code>"cty": "JWT"</code> on the outer JWE.
      </p>
      <CodeBlock
        label="TypeScript · nested JWT (jose)"
        code={`
          import { SignJWT, CompactEncrypt, compactDecrypt, jwtVerify } from 'jose';

          // Issuer: sign, then encrypt
          const signed = await new SignJWT({ role: 'reader' })
            .setProtectedHeader({ alg: 'ES256', kid: 'issuer-1' })
            .setSubject('user_42')
            .setExpirationTime('10m')
            .sign(issuerPrivateKey);

          const nested = await new CompactEncrypt(new TextEncoder().encode(signed))
            .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM', cty: 'JWT' })
            .encrypt(recipientPublicKey);

          // Recipient: decrypt, then verify
          const { plaintext } = await compactDecrypt(nested, recipientPrivateKey);
          const { payload } = await jwtVerify(new TextDecoder().decode(plaintext), issuerPublicKey, {
            algorithms: ['ES256'],
          });
        `}
      />
    </>
  );
}

function Keys() {
  return (
    <>
      <Analogy>A JWKS is the issuer’s public album of stamp photos. kid says which page to look at.</Analogy>
      <CodeBlock
        label="JSON · /.well-known/jwks.json"
        code={`
          {
            "keys": [
              { "kid": "issuer-2026-12", "kty": "EC", "crv": "P-256", "alg": "ES256", "use": "sig",
                "x": "f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU",
                "y": "x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0" }
            ]
          }
        `}
      />
      <h3>Rotating Keys Without Downtime</h3>
      <ol className="steps">
        <li><b>Publish</b> the new key. Keep signing with the old one.</li>
        <li><b>Wait</b> for verifier caches to pick it up.</li>
        <li><b>Switch</b> signing to the new key.</li>
        <li><b>Remove</b> the old key once its tokens expire.</li>
      </ol>
    </>
  );
}

function InPractice() {
  return (
    <>
      <Analogy>
        The access token is a festival wristband: quick to check, works until it expires. The refresh token is your
        box-office ticket: swap it for a new wristband, and the box office can cancel it.
      </Analogy>
      <TokenLifecycle />
      <DataTable
        head={['Token', 'Lives', 'Goes To', 'Store It In (Browser)']}
        rows={[
          ['Access', '5–15 min', 'Your APIs', 'Memory'],
          ['Refresh', 'Days, rotated', 'Auth server only', 'HttpOnly, Secure cookie'],
          ['ID (OIDC)', 'Minutes', 'The client app only', 'Memory; never send it to APIs'],
        ]}
      />
      <Callout tone="warn" title="Not in localStorage">
        <p>Any injected script can read it. On iOS and Android use the Keychain or Keystore.</p>
      </Callout>
    </>
  );
}

function Validation() {
  return (
    <>
      <Analogy>Airport security: one failed checkpoint and the token doesn’t board.</Analogy>
      <ValidationGates />
      <Callout title="Let the Library Do It">
        <p>
          Pass <code>issuer</code>, <code>audience</code> and <code>algorithms</code> to your JWT library and it
          runs every gate for you.
        </p>
      </Callout>
    </>
  );
}

const ATTACKS: readonly Mistake[] = [
  { name: 'alg: none', severity: 'Critical', like: 'A ticket stamped “no check needed”, and the bouncer believes it.', fix: 'Always pass an explicit algorithms allowlist.' },
  { name: 'Algorithm confusion', severity: 'Critical', like: 'The guard lets visitors choose the lock, and one lock’s code is printed on the door (the public key).', fix: 'Bind each key to exactly one algorithm.' },
  { name: 'Weak HMAC secret', severity: 'High', like: 'A 3-digit padlock: take it home and try every code.', fix: 'Use 256+ random bits from a secrets manager.' },
  { name: 'Skipping iss, aud or exp', severity: 'High', like: 'Accepting a cinema ticket for a different film, or last year’s.', fix: 'Check issuer, audience and expiry on every request.' },
  { name: 'kid injection', severity: 'High', like: 'Letting the visitor tell the guard which drawer holds the master key.', fix: 'kid is a lookup into keys you already trust, nothing more.' },
  { name: 'jku, x5u or jwk headers', severity: 'High', like: 'A passport that says “to check me, call this number” (the forger’s friend).', fix: 'Ignore these headers, or allowlist exact URLs.' },
  { name: 'Tokens in localStorage', severity: 'Medium', like: 'Keeping the house key under the doormat: any injected script finds it.', fix: 'HttpOnly cookies or a backend-for-frontend.' },
  { name: 'Weak JWE options', severity: 'Medium', like: 'A strong safe with an old, pickable lock (RSA1_5, unchecked curves).', fix: 'RSA-OAEP-256, a maintained library, a cap on p2c.' },
];

function Attacks() {
  return <MistakeGrid items={ATTACKS} />;
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · sign (jose)"
        code={`
          import { SignJWT } from 'jose';

          const secret = new TextEncoder().encode(process.env.JWT_SECRET); // 32+ random bytes

          const token = await new SignJWT({ role: 'reader' })
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject('user_42')
            .setIssuer('https://auth.example.com')
            .setAudience('orders-api')
            .setIssuedAt()
            .setExpirationTime('15m')
            .sign(secret);
        `}
      />
      <CodeBlock
        label="TypeScript · verify with a JWKS (jose)"
        code={`
          import { createRemoteJWKSet, jwtVerify } from 'jose';

          const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

          const { payload } = await jwtVerify(token, JWKS, {
            issuer: 'https://auth.example.com',
            audience: 'orders-api',
            algorithms: ['ES256'],
          });
        `}
      />
      <CodeBlock
        label="TypeScript · encrypt and decrypt (jose)"
        code={`
          import { EncryptJWT, jwtDecrypt, generateKeyPair } from 'jose';

          const { publicKey, privateKey } = await generateKeyPair('RSA-OAEP-256');

          const jwe = await new EncryptJWT({ ssn: '***-**-1234' })
            .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM', kid: 'bob-key-1' })
            .setIssuedAt()
            .setExpirationTime('5m')
            .encrypt(publicKey);

          const { payload } = await jwtDecrypt(jwe, privateKey, {
            keyManagementAlgorithms: ['RSA-OAEP-256'],
            contentEncryptionAlgorithms: ['A256GCM'],
          });
        `}
      />
      <CodeBlock
        label="Python · verify (PyJWT)"
        code={`
          import jwt  # pip install "pyjwt[crypto]"

          jwks = jwt.PyJWKClient("https://auth.example.com/.well-known/jwks.json")
          signing_key = jwks.get_signing_key_from_jwt(token)

          claims = jwt.decode(
              token,
              signing_key.key,
              algorithms=["ES256"],
              audience="orders-api",
              issuer="https://auth.example.com",
          )
        `}
      />
    </>
  );
}

const READING = [
  { href: 'https://www.scottbrady.io/jose/json-web-encryption', title: 'Understanding JWE', why: 'Clearest deep dive on the five JWE parts and nested JWTs' },
  { href: 'https://auth0.com/blog/demystifying-jose-jwt-family/', title: 'Demystifying JOSE', why: 'How JWT, JWS, JWE, JWK and JWA relate' },
  { href: 'https://auth0.com/resources/ebooks/jwt-handbook', title: 'The JWT Handbook', why: 'Free ebook covering every algorithm in depth' },
  { href: 'https://portswigger.net/web-security/jwt', title: 'PortSwigger JWT Attacks', why: 'Free hands-on labs for each attack above' },
  { href: 'https://www.rfc-editor.org/rfc/rfc8725', title: 'RFC 8725', why: 'JWT Best Current Practices: the official do and don’t list' },
  { href: 'https://www.rfc-editor.org/rfc/rfc7519', title: 'RFC 7519 (JWT)', why: 'The JWT spec; see also RFC 7515 (JWS) and 7516 (JWE)' },
  { href: 'https://github.com/panva/jose', title: 'panva/jose', why: 'The JavaScript and TypeScript library used in the recipes' },
  { href: 'https://github.com/cerberauth/awesome-jwt', title: 'awesome-jwt', why: 'Curated libraries and tools for every language' },
] as const;

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={READING.map((r) => [
        <a href={r.href} target="_blank" rel="noreferrer">
          {r.title}
        </a>,
        r.why,
      ])}
    />
  );
}

const jwt: Topic = {
  id: 'jwt',
  title: 'JWT, JWS & JWE',
  badge: { text: 'JWT', color: '#ff375f' },
  group: 'Security',
  summary: 'Signed and encrypted tokens: how they are built, how to verify them, and how they get attacked.',
  updated: 'December 2026',
  sections: [
    { id: 'family', title: 'The JOSE Family', summary: 'Signed or encrypted: what a stranger can and can’t do.', keywords: 'jose jwt jws jwe jwk jwks jwa overview what is', Content: Family },
    { id: 'anatomy', title: 'Anatomy of a Token', summary: 'Coloured parts, and how to read them by eye.', keywords: 'header payload signature base64url structure parts encoding eyj spot decode', Content: Anatomy },
    { id: 'playground', title: 'Signatures', summary: 'Why a changed token is always caught. Real HS256, in your browser.', keywords: 'playground demo sign verify tamper forge hmac hs256 try', Content: Playground },
    { id: 'claims', title: 'Claims', summary: 'The registered names every library understands.', keywords: 'claims iss sub aud exp nbf iat jti issuer subject audience expiration not before issued at jwt id registered custom scope', Content: Claims },
    { id: 'signing', title: 'Signing Algorithms', summary: 'Who can sign, who can verify, and which to pick.', keywords: 'hs256 rs256 es256 eddsa ed25519 hmac rsa ecdsa symmetric asymmetric algorithm', Content: Signing },
    { id: 'jwe', title: 'JWE: Encrypted Tokens', summary: 'A one-time key locks the payload; the recipient’s key locks that one-time key.', keywords: 'jwe encrypt encryption lockbox cek content key iv nonce oaep gcm dir epk ecdh ciphertext auth tag kid', Content: Encryption },
    { id: 'nested', title: 'Nested JWTs', summary: 'Sign first, then encrypt: secrecy plus proof of who issued it.', keywords: 'nested sign then encrypt cty jws inside jwe', Content: Nested },
    { id: 'keys', title: 'Keys: JWK and JWKS', summary: 'Publishing public keys, picking the right one, rotating safely.', keywords: 'jwk jwks key rotation kid well-known public key endpoint', Content: Keys },
    { id: 'in-practice', title: 'Tokens in Real Apps', summary: 'Access, refresh and ID tokens; where to store them; how to revoke.', keywords: 'access token refresh token id token oidc oauth storage cookie localstorage revoke revocation logout bearer', Content: InPractice },
    { id: 'validation', title: 'Validation Checklist', summary: 'What your API must check, in order, before trusting a token.', keywords: 'validate validation checklist verify api middleware steps', Content: Validation },
    { id: 'attacks', title: 'Attacks and Fixes', summary: 'Eight classic mistakes, each in one line, with its fix.', keywords: 'attack vulnerability alg none algorithm confusion weak secret kid injection jku x5u jwk header rsa1_5 invalid curve p2c security', Content: Attacks },
    { id: 'recipes', title: 'Code Recipes', summary: 'Copy-ready snippets for TypeScript and Python.', keywords: 'code example node javascript typescript jose python pyjwt sign verify encrypt decrypt snippet', Content: Recipes },
    { id: 'reading', title: 'Further Reading', summary: 'Specs, deep dives and practice labs.', keywords: 'links reading rfc spec resources learn more labs', Content: Reading },
  ],
};

export default jwt;
