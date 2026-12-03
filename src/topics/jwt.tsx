/**
 * Topic: JWT, JWS and JWE.
 * Each section's Content is a small component; the data at the bottom ties them together.
 */
import { JweLockbox } from '../components/JweLockbox';
import { JwtPlayground } from '../components/JwtPlayground';
import { SigningModels } from '../components/SigningModels';
import { TokenAnatomy } from '../components/TokenAnatomy';
import { Callout, CodeBlock, DataTable, Disclosure, Glossary } from '../components/ui';
import type { Topic } from './types';

function Family() {
  return (
    <>
      <TokenAnatomy />
      <div className="prose">
        <p>
          A <strong>JWT</strong> is a set of claims, like “this is user 42 and they’re a reader”. It never travels on
          its own. It’s always wrapped in one of two envelopes: a <strong>JWS</strong> (signed: anyone can read it,
          nobody can change it) or a <strong>JWE</strong> (encrypted: only the recipient can read it).
        </p>
      </div>
      <Glossary
        items={[
          ['JWT', 'JSON Web Token. The claims themselves (RFC 7519).'],
          ['JWS', 'JSON Web Signature. The signed envelope, 3 parts. What people usually mean by “JWT” (RFC 7515).'],
          ['JWE', 'JSON Web Encryption. The encrypted envelope, 5 parts (RFC 7516).'],
          ['JWK / JWKS', 'A key written as JSON, and a set of them, usually published at a URL (RFC 7517).'],
          ['JWA', 'The algorithm names you see in headers, such as HS256 or A256GCM (RFC 7518).'],
          ['JOSE', 'JSON Object Signing and Encryption: the umbrella name for all of the above.'],
        ]}
      />
    </>
  );
}

function Anatomy() {
  return (
    <>
      <div className="prose">
        <p>
          Each part is <code>base64url</code>-encoded JSON (or bytes), joined with dots:
        </p>
      </div>
      <CodeBlock
        label="Structure"
        code={`
          base64url(header) + "." + base64url(payload) + "." + base64url(signature)

          signature = HMAC_SHA256( base64url(header) + "." + base64url(payload), secret )
        `}
      />
      <Callout tone="warn" title="Encoded Is Not Encrypted">
        <p>
          Anyone holding a JWS can read every claim; paste one into any decoder and it opens. The signature only proves
          it wasn’t <em>changed</em>. Never put secrets or personal data in a signed token. If the claims must be
          private, use JWE.
        </p>
      </Callout>
      <div className="prose">
        <p>
          <code>base64url</code> is ordinary base64 with <code>+</code> → <code>-</code>, <code>/</code> →{' '}
          <code>_</code>, and no <code>=</code> padding, so tokens are safe in URLs and headers.
        </p>
      </div>
    </>
  );
}

function Playground() {
  return (
    <>
      <JwtPlayground />
      <div className="prose">
        <p>
          Things to try: change <code>role</code> in the claims and watch the signature change; tap{' '}
          <strong>Forge Admin Role</strong> to edit the payload without the secret; set <code>exp</code> to a past
          time. Nothing leaves this page: signing uses the browser’s Web Crypto API.
        </p>
      </div>
    </>
  );
}

function Claims() {
  return (
    <>
      <DataTable
        head={['Claim', 'Means', 'Check It By']}
        rows={[
          [<code>iss</code>, 'Issuer: who made the token', 'Exact match with your trusted issuer URL'],
          [<code>sub</code>, 'Subject: who it’s about (a user or client ID)', 'Use it as the identity; unique per issuer'],
          [<code>aud</code>, 'Audience: who it’s for', 'Must contain this service’s ID'],
          [<code>exp</code>, 'Expires at (Unix seconds)', 'Reject when now ≥ exp (allow ~60 s skew)'],
          [<code>nbf</code>, 'Not valid before', 'Reject when now < nbf'],
          [<code>iat</code>, 'Issued at', 'Sanity check; useful for max-age rules'],
          [<code>jti</code>, 'Unique token ID', 'Store it to block replays or revoke one token'],
        ]}
      />
      <Callout title="Custom Claims">
        <p>
          Keep them small and non-sensitive (<code>role</code>, <code>scope</code>, <code>tenant</code>). Every claim
          rides along on every request, and every claim is readable in a JWS.
        </p>
      </Callout>
    </>
  );
}

function Signing() {
  return (
    <>
      <SigningModels />
      <Callout title="Rule of Thumb">
        <p>
          One service that issues and checks its own tokens can use <strong>HS256</strong> with a long random secret.
          As soon as a second service verifies tokens, switch to an asymmetric algorithm (<strong>ES256</strong> or{' '}
          <strong>EdDSA</strong>; <strong>RS256</strong> for the widest compatibility) and publish the public key as a
          JWKS.
        </p>
      </Callout>
    </>
  );
}

function Encryption() {
  return (
    <>
      <JweLockbox />
      <div className="prose">
        <p>
          JWE uses two locks. A random <strong>content key</strong> encrypts the payload (fast, symmetric AES). The
          recipient’s key then locks that content key. Only the second lock changes between modes: the header’s{' '}
          <code>alg</code> names it, and <code>enc</code> names the first.
        </p>
      </div>
      <Glossary
        items={[
          ['kid', 'Key ID. Tells the recipient which of their keys to use.'],
          ['IV / nonce', 'Random bytes used once, so identical payloads encrypt differently. Never reuse one with the same key.'],
          ['OAEP', 'The safe padding scheme for RSA encryption. Use RSA-OAEP-256, never RSA1_5.'],
          ['GCM', 'AES mode that encrypts and produces an auth tag in one pass (authenticated encryption).'],
          ['Ciphertext', 'The payload after encryption: unreadable bytes.'],
          ['Auth tag', 'A tamper seal over the ciphertext and header. One changed byte and decryption fails.'],
          ['epk', 'Ephemeral public key. In ECDH modes, the sender’s throwaway public key, sent in the header.'],
          ['dir', 'Direct mode. Both sides already share the key and use it as the content key, so the encrypted-key part is empty.'],
        ]}
      />
      <DataTable
        head={['alg (Locks the Key)', 'How', 'Notes']}
        rows={[
          ['RSA-OAEP-256', 'Recipient’s RSA public key', 'Common, widely supported'],
          ['ECDH-ES+A256KW', 'Key agreement, then AES key wrap', 'Small keys; validate the epk point'],
          ['ECDH-ES', 'Key agreement; the result is the content key', 'Encrypted-key part is empty'],
          ['A256KW / A256GCMKW', 'Shared AES key wraps the content key', 'Both sides hold one secret'],
          ['dir', 'Shared key used directly', 'Simplest; no key wrapping'],
          ['RSA1_5', 'Old RSA padding', 'Avoid: padding-oracle attacks'],
        ]}
      />
      <DataTable
        head={['enc (Locks the Payload)', 'Notes']}
        rows={[
          ['A256GCM', 'Recommended. AES-GCM with a 96-bit IV'],
          ['A128CBC-HS256', 'AES-CBC with a separate HMAC; fine, but larger and slower'],
        ]}
      />
    </>
  );
}

function Nested() {
  return (
    <>
      <div className="prose">
        <p>
          Encryption alone proves only that someone with the recipient’s <em>public</em> key made the token, which
          could be anyone. To prove the <em>issuer</em>, sign the claims as a JWS, then encrypt the whole JWS as the JWE
          payload with <code>"cty": "JWT"</code>. The receiver decrypts first, then verifies the inner signature.
        </p>
      </div>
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
      <div className="prose">
        <p>
          Issuers publish their public keys as a <strong>JWKS</strong>, usually at <code>/.well-known/jwks.json</code>.
          Verifiers fetch it, cache it, and pick the key whose <code>kid</code> matches the token header.
        </p>
      </div>
      <CodeBlock
        label="JSON · JWKS"
        code={`
          {
            "keys": [
              {
                "kty": "EC",
                "crv": "P-256",
                "kid": "issuer-2026-12",
                "use": "sig",
                "alg": "ES256",
                "x": "f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU",
                "y": "x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0"
              }
            ]
          }
        `}
      />
      <h3>Rotating Keys Without Downtime</h3>
      <ol className="prose">
        <li>Add the new public key to the JWKS. Keep signing with the old one.</li>
        <li>Wait longer than verifiers cache the JWKS (often 10 to 60 minutes).</li>
        <li>
          Start signing with the new key (new <code>kid</code>).
        </li>
        <li>Once the last old token has expired, remove the old key.</li>
      </ol>
      <Callout title="Unknown kid?">
        <p>Refetch the JWKS once (rate-limited), then reject. Never fall back to trying every key.</p>
      </Callout>
    </>
  );
}

function InPractice() {
  return (
    <>
      <DataTable
        head={['Token', 'Lifetime', 'Sent To', 'Purpose']}
        rows={[
          ['Access token', '5 to 15 min', 'Your APIs (Authorization: Bearer …)', 'Proves what the caller may do'],
          ['Refresh token', 'Days; rotated on use', 'Only the auth server', 'Gets new access tokens'],
          ['ID token (OIDC)', 'Minutes', 'Only the client app', 'Tells the app who signed in. Never use it to call APIs'],
        ]}
      />
      <h3>Where to Keep Them</h3>
      <ul className="prose">
        <li>
          <strong>Browser apps:</strong> refresh token in an <code>HttpOnly; Secure; SameSite</code> cookie, access
          token in memory. Or keep tokens on a small backend (the “backend for frontend” pattern).
        </li>
        <li>
          <strong>Avoid localStorage</strong> for tokens: any script injected through an XSS bug can read it.
        </li>
        <li>
          <strong>iOS and Android:</strong> the Keychain and the Android Keystore.
        </li>
      </ul>
      <h3>Logging Out and Revoking</h3>
      <div className="prose">
        <p>
          A JWT stays valid until <code>exp</code>, even after the user logs out. Keep access tokens short, revoke the
          refresh token on the server, and for emergencies keep a deny-list of <code>jti</code> values (or rotate the
          signing key to invalidate everything).
        </p>
      </div>
    </>
  );
}

function Validation() {
  return (
    <>
      <ol className="prose">
        <li>Split it: exactly 3 parts (JWS) or 5 (JWE). Reject anything else.</li>
        <li>
          Check <code>alg</code> against an allowlist <em>for that key</em>. Reject <code>none</code>.
        </li>
        <li>
          Pick the key by <code>kid</code> from your own trusted JWKS, never from the token.
        </li>
        <li>Verify the signature (JWE: decrypt and check the tag).</li>
        <li>
          Check <code>exp</code> and <code>nbf</code>, allowing about 60 seconds of clock skew.
        </li>
        <li>
          Check <code>iss</code> is exactly your issuer.
        </li>
        <li>
          Check <code>aud</code> includes this service.
        </li>
        <li>
          Check <code>typ</code> if you use several token kinds (access tokens use <code>at+jwt</code>, RFC 9068).
        </li>
        <li>
          Only now authorize, using <code>scope</code> or roles.
        </li>
      </ol>
      <Callout title="Let the Library Do It">
        <p>
          Good libraries (jose, PyJWT, golang-jwt, Nimbus) run all of these when you pass <code>issuer</code>,{' '}
          <code>audience</code> and <code>algorithms</code>. Most bugs come from leaving those options out.
        </p>
      </Callout>
    </>
  );
}

function Attacks() {
  return (
    <>
      <Disclosure title="alg: none" tag="Critical">
        <p>
          The attacker sets <code>"alg": "none"</code>, removes the signature, and an old library accepts it.
        </p>
        <p>
          <strong>Fix:</strong> always pass an explicit <code>algorithms</code> allowlist.
        </p>
      </Disclosure>
      <Disclosure title="Algorithm confusion (RS256 → HS256)" tag="Critical">
        <p>
          The server’s RSA <em>public</em> key is used as an HMAC secret. The attacker, who also has the public key,
          signs with HS256 and the server accepts.
        </p>
        <p>
          <strong>Fix:</strong> bind each key to one algorithm; never let the token header choose.
        </p>
      </Disclosure>
      <Disclosure title="Weak HMAC secret" tag="High">
        <p>Short or guessable secrets are cracked offline from a single token, with tools like hashcat.</p>
        <p>
          <strong>Fix:</strong> at least 256 random bits from a secure generator, stored in a secrets manager.
        </p>
      </Disclosure>
      <Disclosure title="Missing iss, aud or exp checks" tag="High">
        <p>A token minted for one service, or long expired, is replayed against another.</p>
        <p>
          <strong>Fix:</strong> verify issuer, audience and expiry on every request.
        </p>
      </Disclosure>
      <Disclosure title="kid injection" tag="High">
        <p>
          <code>kid</code> is fed into a file path or SQL query (<code>../../dev/null</code>, <code>' OR 1=1</code>),
          letting the attacker choose the key.
        </p>
        <p>
          <strong>Fix:</strong> treat <code>kid</code> as a lookup into a fixed set of keys you already trust.
        </p>
      </Disclosure>
      <Disclosure title="jku, x5u or embedded jwk headers" tag="High">
        <p>The token points at, or carries, the attacker’s own key.</p>
        <p>
          <strong>Fix:</strong> ignore these headers, or allowlist exact URLs.
        </p>
      </Disclosure>
      <Disclosure title="JWE: RSA1_5, invalid curves, huge p2c" tag="JWE">
        <p>
          RSA1_5 allows padding-oracle attacks. Unvalidated ECDH <code>epk</code> points can leak the private key. A
          huge PBES2 <code>p2c</code> burns CPU.
        </p>
        <p>
          <strong>Fix:</strong> RSA-OAEP-256 only, a maintained library that validates curves, and a cap on{' '}
          <code>p2c</code>.
        </p>
      </Disclosure>
      <Disclosure title="Tokens in localStorage" tag="Medium">
        <p>Any XSS bug can read them and send them anywhere.</p>
        <p>
          <strong>Fix:</strong> HttpOnly cookies or a backend-for-frontend; keep access tokens short-lived.
        </p>
      </Disclosure>
    </>
  );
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
    { id: 'family', title: 'The JOSE Family', summary: 'Five acronyms, one idea: JSON that is signed, encrypted, or both.', keywords: 'jose jwt jws jwe jwk jwks jwa overview what is', Content: Family },
    { id: 'anatomy', title: 'Anatomy of a Signed JWT', summary: 'Header, payload and signature, joined by dots.', keywords: 'header payload signature base64url structure parts encoding', Content: Anatomy },
    { id: 'playground', title: 'Try It: Sign and Verify', summary: 'Real HS256 tokens, made and checked in your browser.', keywords: 'playground demo sign verify tamper forge hmac hs256 try', Content: Playground },
    { id: 'claims', title: 'Claims', summary: 'The registered names every library understands.', keywords: 'claims iss sub aud exp nbf iat jti registered custom scope', Content: Claims },
    { id: 'signing', title: 'Signing Algorithms', summary: 'Who can sign, who can verify, and which to pick.', keywords: 'hs256 rs256 es256 eddsa ed25519 hmac rsa ecdsa symmetric asymmetric algorithm', Content: Signing },
    { id: 'jwe', title: 'JWE: Encrypted Tokens', summary: 'A one-time key locks the payload; the recipient’s key locks that one-time key.', keywords: 'jwe encrypt encryption lockbox cek content key iv nonce oaep gcm dir epk ecdh ciphertext auth tag kid', Content: Encryption },
    { id: 'nested', title: 'Nested JWTs', summary: 'Sign first, then encrypt: secrecy plus proof of who issued it.', keywords: 'nested sign then encrypt cty jws inside jwe', Content: Nested },
    { id: 'keys', title: 'Keys: JWK and JWKS', summary: 'Publishing public keys, picking the right one, rotating safely.', keywords: 'jwk jwks key rotation kid well-known public key endpoint', Content: Keys },
    { id: 'in-practice', title: 'Tokens in Real Apps', summary: 'Access, refresh and ID tokens; where to store them; how to revoke.', keywords: 'access token refresh token id token oidc oauth storage cookie localstorage revoke revocation logout bearer', Content: InPractice },
    { id: 'validation', title: 'Validation Checklist', summary: 'What your API must check, in order, before trusting a token.', keywords: 'validate validation checklist verify api middleware steps', Content: Validation },
    { id: 'attacks', title: 'Attacks and Fixes', summary: 'The classic mistakes, and the fix for each.', keywords: 'attack vulnerability alg none algorithm confusion weak secret kid injection jku x5u jwk header rsa1_5 invalid curve p2c security', Content: Attacks },
    { id: 'recipes', title: 'Code Recipes', summary: 'Copy-ready snippets for TypeScript and Python.', keywords: 'code example node javascript typescript jose python pyjwt sign verify encrypt decrypt snippet', Content: Recipes },
    { id: 'reading', title: 'Further Reading', summary: 'Specs, deep dives and practice labs.', keywords: 'links reading rfc spec resources learn more labs', Content: Reading },
  ],
};

export default jwt;
