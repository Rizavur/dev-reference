// Topic: JWT, JWS and JWE
//
// A topic is a plain object: id, title, summary, and a list of sections.
// Each section has a render() that returns markup, plus keywords for search.

import { html } from '../lib/react.js';
import { Callout, Code, Table, Glossary, C, Expand } from '../components/ui.js';
import { TokenAnatomy } from '../components/TokenAnatomy.js';
import { JwtPlayground } from '../components/JwtPlayground.js';
import { SigningModels } from '../components/SigningModels.js';
import { JweLockbox } from '../components/JweLockbox.js';

export default {
  id: 'jwt',
  title: 'JWT, JWS & JWE',
  badge: { text: 'JWT', color: '#ff375f' },
  group: 'Security',
  summary: 'Signed and encrypted tokens: how they are built, how to verify them, and how they get attacked.',
  updated: 'December 2026',

  sections: [
    // ─────────────────────────────────────────────
    {
      id: 'family',
      title: 'The JOSE Family',
      summary: 'Five acronyms, one idea: JSON that is signed, encrypted, or both.',
      keywords: 'jose jwt jws jwe jwk jwks jwa overview what is',
      render: () => html`
        <${TokenAnatomy} />
        <div className="prose">
          <p>
            A <strong>JWT</strong> is a set of claims, like “this is user 42 and they’re a reader”.
            It never travels on its own. It’s always wrapped in one of two envelopes: a
            <strong>JWS</strong> (signed: anyone can read it, nobody can change it) or a
            <strong>JWE</strong> (encrypted: only the recipient can read it).
          </p>
        </div>
        <${Glossary} items=${[
          ['JWT', 'JSON Web Token. The claims themselves (RFC 7519).'],
          ['JWS', 'JSON Web Signature. Signed envelope, 3 parts. What people usually mean by “JWT” (RFC 7515).'],
          ['JWE', 'JSON Web Encryption. Encrypted envelope, 5 parts (RFC 7516).'],
          ['JWK / JWKS', 'A key written as JSON, and a set of them, usually published at a URL (RFC 7517).'],
          ['JWA', 'The list of algorithm names you see in headers, such as HS256 or A256GCM (RFC 7518).'],
          ['JOSE', 'JSON Object Signing and Encryption: the umbrella name for all of the above.'],
        ]} />
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'anatomy',
      title: 'Anatomy of a Signed JWT',
      summary: 'Header, payload, signature, joined by dots.',
      keywords: 'header payload signature base64url structure parts encoding',
      render: () => html`
        <div className="prose">
          <p>Each part is <${C}>base64url<//>-encoded JSON (or bytes), joined with dots:</p>
        </div>
        <${Code} lang="text">${`
base64url(header) + "." + base64url(payload) + "." + base64url(signature)

signature = HMAC_SHA256( base64url(header) + "." + base64url(payload), secret )
        `}<//>
        <${Callout} tone="warn" title="Encoded is not encrypted">
          <p>
            Anyone holding a JWS can read every claim; paste one into any decoder and it opens.
            The signature only proves it wasn’t <em>changed</em>. Never put secrets or personal
            data in a signed token. If the claims must be private, use JWE.
          </p>
        <//>
        <div className="prose">
          <p>
            <${C}>base64url<//> is ordinary base64 with <${C}>+<//> → <${C}>-<//>, <${C}>/<//> → <${C}>_<//>, and no
            <${C}>=<//> padding, so tokens are safe in URLs and headers.
          </p>
        </div>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'playground',
      title: 'Try It: Sign and Verify',
      summary: 'Real HS256 tokens, made and checked in your browser.',
      keywords: 'playground demo sign verify tamper forge hmac hs256 try',
      render: () => html`
        <${JwtPlayground} />
        <div className="prose">
          <p>
            Things to try: change <${C}>role<//> in the claims and watch the signature change;
            tap <strong>Forge Admin Role</strong> to edit the payload without the secret; change
            <${C}>exp<//> to a past time. Nothing leaves this page: signing uses the browser’s Web Crypto API.
          </p>
        </div>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'claims',
      title: 'Claims',
      summary: 'The registered names every library understands.',
      keywords: 'claims iss sub aud exp nbf iat jti registered custom scope',
      render: () => html`
        <${Table}
          head=${['Claim', 'Means', 'Check it by']}
          rows=${[
            [html`<${C}>iss<//>`, 'Issuer: who made the token', 'Exact match with your trusted issuer URL'],
            [html`<${C}>sub<//>`, 'Subject: who it’s about (a user or client ID)', 'Use it as the identity; it’s unique per issuer'],
            [html`<${C}>aud<//>`, 'Audience: who it’s for', 'Must contain this service’s ID'],
            [html`<${C}>exp<//>`, 'Expires at (Unix seconds)', 'Reject when now ≥ exp (allow ~60 s skew)'],
            [html`<${C}>nbf<//>`, 'Not valid before', 'Reject when now < nbf'],
            [html`<${C}>iat<//>`, 'Issued at', 'Sanity check; useful for max-age rules'],
            [html`<${C}>jti<//>`, 'Unique token ID', 'Store it to block replays or revoke one token'],
          ]}
        />
        <${Callout} title="Custom claims">
          <p>
            Keep them small and non-sensitive (<${C}>role<//>, <${C}>scope<//>, <${C}>tenant<//>). Every
            claim rides along on every request, and every claim is readable in a JWS.
          </p>
        <//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'signing',
      title: 'Signing Algorithms',
      summary: 'Who can sign, who can verify, and which to pick.',
      keywords: 'hs256 rs256 es256 eddsa ed25519 hmac rsa ecdsa symmetric asymmetric algorithm',
      render: () => html`
        <${SigningModels} />
        <${Callout} title="Rule of thumb">
          <p>
            One service that issues and checks its own tokens can use <strong>HS256</strong> with a
            long random secret. As soon as a second service verifies tokens, switch to an asymmetric
            algorithm (<strong>ES256</strong> or <strong>EdDSA</strong>; <strong>RS256</strong> for the
            widest compatibility) and publish the public key as a JWKS.
          </p>
        <//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'jwe',
      title: 'JWE: Encrypted Tokens',
      summary: 'A one-time key locks the payload; the recipient’s key locks that one-time key.',
      keywords: 'jwe encrypt encryption lockbox cek content key iv nonce oaep gcm dir epk ecdh ciphertext auth tag kid',
      render: () => html`
        <${JweLockbox} />
        <div className="prose">
          <p>
            JWE uses two locks. A random <strong>content key</strong> encrypts the payload (fast,
            symmetric AES). The recipient’s key then locks that content key. Only the second
            lock changes between modes, and the header’s <${C}>alg<//> says which one was used;
            <${C}>enc<//> names the first.
          </p>
        </div>
        <${Glossary} items=${[
          ['kid', 'Key ID. Tells the recipient which of their keys to use.'],
          ['IV / nonce', 'Random bytes used once, so identical payloads encrypt differently. Never reuse one with the same key.'],
          ['OAEP', 'The safe padding scheme for RSA encryption. Use RSA-OAEP-256, never RSA1_5.'],
          ['GCM', 'AES mode that encrypts and produces an auth tag in one pass (authenticated encryption).'],
          ['Ciphertext', 'The payload after encryption: unreadable bytes.'],
          ['Auth tag', 'A tamper seal over the ciphertext and header. One changed byte and decryption fails.'],
          ['epk', 'Ephemeral public key. In ECDH modes, the sender’s throwaway public key, sent in the header.'],
          ['dir', 'Direct mode. Both sides already share the key; it’s used as the content key, so the encrypted-key part is empty.'],
        ]} />
        <${Table}
          head=${['alg (locks the key)', 'How', 'Notes']}
          rows=${[
            ['RSA-OAEP-256', 'Recipient’s RSA public key', 'Common, widely supported'],
            ['ECDH-ES+A256KW', 'Key agreement, then AES key wrap', 'Small keys; validate the epk point'],
            ['ECDH-ES', 'Key agreement; the result is the content key', 'Encrypted-key part is empty'],
            ['A256KW / A256GCMKW', 'Shared AES key wraps the content key', 'Both sides hold one secret'],
            ['dir', 'Shared key used directly', 'Simplest; no key wrapping'],
            ['RSA1_5', 'Old RSA padding', 'Avoid: padding-oracle attacks'],
          ]}
        />
        <${Table}
          head=${['enc (locks the payload)', 'Notes']}
          rows=${[
            ['A256GCM', 'Recommended. AES-GCM with a 96-bit IV'],
            ['A128CBC-HS256', 'AES-CBC with a separate HMAC; fine, but larger and slower'],
          ]}
        />
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'nested',
      title: 'Nested JWTs',
      summary: 'Sign first, then encrypt: secrecy plus proof of who issued it.',
      keywords: 'nested sign then encrypt cty jws inside jwe',
      render: () => html`
        <div className="prose">
          <p>
            Encryption alone proves only that someone with the recipient’s <em>public</em> key made
            the token, which could be anyone. To prove the <em>issuer</em>, sign the claims as a JWS,
            then encrypt the whole JWS as the JWE payload with <${C}>"cty": "JWT"<//>. The receiver
            decrypts first, then verifies the inner signature.
          </p>
        </div>
        <${Code} lang="JavaScript (jose)">${`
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
        `}<//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'keys',
      title: 'Keys: JWK and JWKS',
      summary: 'Publishing public keys, picking the right one, rotating safely.',
      keywords: 'jwk jwks key rotation kid well-known public key endpoint',
      render: () => html`
        <div className="prose">
          <p>
            Issuers publish their public keys as a <strong>JWKS</strong>, usually at
            <${C}>/.well-known/jwks.json<//>. Verifiers fetch it, cache it, and pick the key whose
            <${C}>kid<//> matches the token header.
          </p>
        </div>
        <${Code} lang="JSON (JWKS)">${`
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
        `}<//>
        <h3>Rotating keys without downtime</h3>
        <ol className="prose">
          <li>Add the new public key to the JWKS. Keep signing with the old one.</li>
          <li>Wait longer than verifiers cache the JWKS (often 10 to 60 minutes).</li>
          <li>Start signing with the new key (new <${C}>kid<//>).</li>
          <li>Once the last old token has expired, remove the old key.</li>
        </ol>
        <${Callout} tone="tip" title="Unknown kid?">
          <p>Refetch the JWKS once (rate-limited), then reject. Never fall back to “try every key”.</p>
        <//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'in-practice',
      title: 'Tokens in Real Apps',
      summary: 'Access, refresh and ID tokens; where to store them; how to revoke.',
      keywords: 'access token refresh token id token oidc oauth storage cookie localstorage revoke revocation logout bearer',
      render: () => html`
        <${Table}
          head=${['Token', 'Lifetime', 'Sent to', 'Purpose']}
          rows=${[
            ['Access token', '5 to 15 min', 'Your APIs (Authorization: Bearer …)', 'Proves what the caller may do'],
            ['Refresh token', 'Days; rotated on use', 'Only the auth server', 'Gets new access tokens'],
            ['ID token (OIDC)', 'Minutes', 'Only the client app', 'Tells the app who signed in. Never use it to call APIs'],
          ]}
        />
        <h3>Where to keep them</h3>
        <ul className="prose">
          <li><strong>Browser apps:</strong> refresh token in an <${C}>HttpOnly; Secure; SameSite<//> cookie, access token in memory. Or keep tokens on a small backend (the “backend for frontend” pattern).</li>
          <li><strong>Avoid localStorage</strong> for tokens: any script injected by an XSS bug can read it.</li>
          <li><strong>iOS and Android:</strong> the Keychain and the Android Keystore.</li>
        </ul>
        <h3>Logging out and revoking</h3>
        <div className="prose">
          <p>
            A JWT stays valid until <${C}>exp<//>, even after the user logs out. Keep access tokens
            short, revoke the refresh token on the server, and for emergencies keep a deny-list of
            <${C}>jti<//> values (or rotate the signing key to invalidate everything).
          </p>
        </div>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'validation',
      title: 'Validation Checklist',
      summary: 'What your API must check, in order, before trusting a token.',
      keywords: 'validate validation checklist verify api middleware steps',
      render: () => html`
        <ol className="prose">
          <li>Split it: exactly 3 parts (JWS) or 5 (JWE). Reject anything else.</li>
          <li>Check <${C}>alg<//> against an allowlist <em>for that key</em>. Reject <${C}>none<//>.</li>
          <li>Pick the key by <${C}>kid<//> from your own trusted JWKS, never from the token.</li>
          <li>Verify the signature (JWE: decrypt and check the tag).</li>
          <li>Check <${C}>exp<//> and <${C}>nbf<//>, allowing about 60 seconds of clock skew.</li>
          <li>Check <${C}>iss<//> is exactly your issuer.</li>
          <li>Check <${C}>aud<//> includes this service.</li>
          <li>Check <${C}>typ<//> if you use several token kinds (access tokens use <${C}>at+jwt<//>, RFC 9068).</li>
          <li>Only now authorize, using <${C}>scope<//> or roles.</li>
        </ol>
        <${Callout} title="Let the library do it">
          <p>
            Good libraries (jose, PyJWT, golang-jwt, Nimbus) run all of these when you pass
            <${C}>issuer<//>, <${C}>audience<//> and <${C}>algorithms<//>. Most bugs come from leaving those options out.
          </p>
        <//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'attacks',
      title: 'Attacks and Fixes',
      summary: 'The classic mistakes, and the one-line fix for each.',
      keywords: 'attack vulnerability alg none algorithm confusion weak secret kid injection jku x5u jwk header rsa1_5 invalid curve p2c security',
      render: () => html`
        <${Expand} title="alg: none" tag="Critical">
          <p>The attacker sets <${C}>"alg": "none"<//>, removes the signature, and an old library accepts it.</p>
          <p><strong>Fix:</strong> always pass an explicit <${C}>algorithms<//> allowlist.</p>
        <//>
        <${Expand} title="Algorithm confusion (RS256 → HS256)" tag="Critical">
          <p>The server’s RSA <em>public</em> key is used as an HMAC secret. The attacker, who also has the public key, signs with HS256 and the server accepts.</p>
          <p><strong>Fix:</strong> bind each key to one algorithm; never let the token header choose.</p>
        <//>
        <${Expand} title="Weak HMAC secret" tag="High">
          <p>Short or guessable secrets are cracked offline from a single token with tools like hashcat.</p>
          <p><strong>Fix:</strong> at least 256 random bits from a secure generator, stored in a secrets manager.</p>
        <//>
        <${Expand} title="Missing iss, aud or exp checks" tag="High">
          <p>A token minted for one service, or long expired, is replayed against another.</p>
          <p><strong>Fix:</strong> verify issuer, audience and expiry on every request.</p>
        <//>
        <${Expand} title="kid injection" tag="High">
          <p><${C}>kid<//> is fed into a file path or SQL query (<${C}>../../dev/null<//>, <${C}>' OR 1=1<//>), letting the attacker choose a key.</p>
          <p><strong>Fix:</strong> treat <${C}>kid<//> as a lookup into a fixed set of keys you already trust.</p>
        <//>
        <${Expand} title="jku, x5u or embedded jwk headers" tag="High">
          <p>The token points at, or carries, the attacker’s own key.</p>
          <p><strong>Fix:</strong> ignore these headers, or allowlist exact URLs.</p>
        <//>
        <${Expand} title="JWE: RSA1_5, invalid curves, huge p2c" tag="JWE">
          <p>RSA1_5 allows padding-oracle attacks. Unvalidated ECDH <${C}>epk<//> points can leak the private key. A huge PBES2 <${C}>p2c<//> burns CPU.</p>
          <p><strong>Fix:</strong> RSA-OAEP-256 only, a maintained library that validates curves, and a cap on <${C}>p2c<//>.</p>
        <//>
        <${Expand} title="Tokens in localStorage" tag="Medium">
          <p>Any XSS bug can read and send them anywhere.</p>
          <p><strong>Fix:</strong> HttpOnly cookies or a backend-for-frontend; keep access tokens short-lived.</p>
        <//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'recipes',
      title: 'Code Recipes',
      summary: 'Copy-ready snippets for Node and Python.',
      keywords: 'code example node javascript jose python pyjwt sign verify encrypt decrypt snippet',
      render: () => html`
        <${Code} lang="Node · sign (jose)">${`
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
        `}<//>
        <${Code} lang="Node · verify with a JWKS (jose)">${`
import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

const { payload } = await jwtVerify(token, JWKS, {
  issuer: 'https://auth.example.com',
  audience: 'orders-api',
  algorithms: ['ES256'],
});
        `}<//>
        <${Code} lang="Node · encrypt and decrypt (jose)">${`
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
        `}<//>
        <${Code} lang="Python · verify (PyJWT)">${`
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
        `}<//>
      `,
    },

    // ─────────────────────────────────────────────
    {
      id: 'reading',
      title: 'Further Reading',
      summary: 'Specs, deep dives and practice labs.',
      keywords: 'links reading rfc spec resources learn more labs',
      render: () => html`
        <${Table}
          head=${['Resource', 'Why read it']}
          rows=${[
            [html`<a href="https://www.scottbrady.io/jose/json-web-encryption">Understanding JWE</a>`, 'Clearest deep dive on the five JWE parts and nested JWTs'],
            [html`<a href="https://auth0.com/blog/demystifying-jose-jwt-family/">Demystifying JOSE</a>`, 'How JWT, JWS, JWE, JWK and JWA relate'],
            [html`<a href="https://auth0.com/resources/ebooks/jwt-handbook">The JWT Handbook</a>`, 'Free ebook covering every algorithm in depth'],
            [html`<a href="https://portswigger.net/web-security/jwt">PortSwigger JWT attacks</a>`, 'Free hands-on labs for each attack above'],
            [html`<a href="https://www.rfc-editor.org/rfc/rfc8725">RFC 8725</a>`, 'JWT Best Current Practices: the official do and don’t list'],
            [html`<a href="https://www.rfc-editor.org/rfc/rfc7519">RFC 7519</a>, <a href="https://www.rfc-editor.org/rfc/rfc7515">7515</a>, <a href="https://www.rfc-editor.org/rfc/rfc7516">7516</a>`, 'The JWT, JWS and JWE specs'],
            [html`<a href="https://github.com/panva/jose">panva/jose</a>`, 'The JavaScript library used in the recipes'],
            [html`<a href="https://github.com/cerberauth/awesome-jwt">awesome-jwt</a>`, 'Curated libraries and tools for every language'],
          ]}
        />
      `,
    },
  ],
};
