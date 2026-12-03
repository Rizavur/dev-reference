/**
 * Topic: Singpass Login and Myinfo on the FAPI 2.0 security profile.
 * Facts follow the Singpass developer docs (changelog and integration guide) as of December 2026.
 */
import {
  Analogy,
  Callout,
  Checklist,
  CodeBlock,
  DataTable,
  FlowStepper,
  Glossary,
  MistakeGrid,
  type ChecklistItem,
  type FlowStep,
  type Lane,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';

function FrontDoor() {
  return (
    <>
      <Analogy>
        Singpass is the national front door, and FAPI 2.0 is the extra security at it: your request arrives in a sealed
        envelope (PAR), with a signed letter of introduction (client assertion), carrying a key that only works in your
        hand (DPoP), and the ID card you get back is sealed too (encrypted ID token).
      </Analogy>
      <DataTable
        head={['Product', 'Gives Your App', 'Built On']}
        rows={[
          ['Singpass Login', 'A verified sign-in: who the person is (a UUID, plus NRIC/FIN if you ask)', 'OpenID Connect + FAPI 2.0'],
          ['Myinfo (v5)', 'Government-verified personal data to pre-fill forms, with consent', 'The same flow, plus the userinfo endpoint'],
          ['Corppass', 'Sign-in on behalf of a business, with the user’s roles', 'Its own FAPI 2.0 authorization API'],
          ['Myinfo Business (v3)', 'Verified company data', 'The Corppass FAPI 2.0 API'],
        ]}
      />
      <Callout tone="warn" title="Deadlines">
        <p>
          Singpass Login and Myinfo apps must be FAPI 2.0-compliant by <strong>31 December 2026</strong>; app
          registrations after 10 February 2026 already had to be. Myinfo v3/v4 partners had until end September 2026 to
          move to v5. Corppass services onboarded before 23 March 2026 must migrate by 31 March 2027.
        </p>
      </Callout>
    </>
  );
}

const LANES: readonly Lane[] = [
  { id: 'you', label: 'You' },
  { id: 'app', label: 'App Backend' },
  { id: 'singpass', label: 'Singpass' },
];

const STEPS: readonly FlowStep[] = [
  {
    from: 'app',
    to: 'app',
    label: 'PKCE verifier + DPoP key pair',
    title: 'Prepare Secrets',
    text: 'Your backend makes a PKCE code verifier and a DPoP key pair. The DPoP private key never leaves your server; it will prove every later request comes from you.',
  },
  {
    from: 'app',
    to: 'singpass',
    label: 'POST PAR · client_assertion · DPoP · code_challenge · scope · nonce',
    title: 'Push the Request (PAR)',
    text: 'Instead of putting parameters in the browser URL, your backend POSTs them straight to Singpass, signed in with a client assertion (a short-lived JWT signed by your key) and a DPoP proof.',
    colour: 'purple',
  },
  {
    from: 'singpass',
    to: 'app',
    label: '201 · request_uri',
    title: 'Get a Ticket',
    text: 'Singpass validates and stores the request, and returns a request_uri: a short-lived reference to it.',
    colour: 'purple',
  },
  {
    from: 'app',
    to: 'you',
    label: '302 → /auth?client_id=…&request_uri=…',
    title: 'Send the User With Just the Ticket',
    text: 'The browser URL now carries only client_id and request_uri. Nothing to tamper with.',
  },
  {
    from: 'singpass',
    to: 'singpass',
    label: 'Scan QR in the Singpass app · consent',
    title: 'User Signs In',
    text: 'The person authenticates with the Singpass app (and consents to share data, for Myinfo).',
    colour: 'orange',
  },
  {
    from: 'singpass',
    to: 'you',
    label: '302 → https://your-app/callback?code=…&state=…',
    title: 'Code Comes Back',
    text: 'Back to your https redirect URL (custom app schemes are no longer allowed; mobile apps use Universal Links or App Links). Errors also arrive here, so handle them.',
    colour: 'orange',
  },
  {
    from: 'app',
    to: 'singpass',
    label: 'POST /token · code · code_verifier · client_assertion · DPoP',
    title: 'Swap the Code',
    text: 'Your backend proves three things at once: it started the flow (code_verifier), it is the registered app (client_assertion), and it holds the DPoP key.',
    colour: 'green',
  },
  {
    from: 'singpass',
    to: 'app',
    label: 'DPoP-bound access_token + ID token (JWE)',
    title: 'Sealed Tokens Arrive',
    text: 'The ID token is always encrypted to your encryption key. Decrypt it, then verify its signature, issuer, audience and nonce. sub is now a UUID; NRIC/FIN arrives in sub_attributes if you requested user.identity.',
    colour: 'green',
  },
  {
    from: 'app',
    to: 'singpass',
    label: 'GET /userinfo · Authorization: DPoP <token> · DPoP proof',
    title: 'Myinfo: Fetch the Person',
    text: 'Myinfo apps call userinfo with the DPoP-bound token and a fresh proof. The response is encrypted; data sits under person_info. (Login-only apps skip this step.)',
    colour: 'green',
  },
];

function Flow() {
  return (
    <>
      <FlowStepper lanes={LANES} steps={STEPS} />
      <Glossary
        items={[
          ['PAR', 'Pushed Authorization Request (RFC 9126): send the sign-in request server-to-server and get a request_uri back.'],
          ['PKCE', 'A one-time secret proving the code swap is done by whoever started the flow. Enforced for every integration.'],
          ['Client assertion', 'A short-lived JWT your app signs with its private key, instead of a client secret (private_key_jwt).'],
          ['DPoP', 'Demonstrating Proof of Possession (RFC 9449): each request carries a fresh signed proof, so a stolen token is useless without your key.'],
          ['JWKS', 'Your public keys, published at a URL Singpass reads: a signing key (sig) and an encryption key (enc).'],
          ['acr / amr', 'How strongly the user authenticated (acr), and which factors they used (amr). Singpass recommends reading acr.'],
        ]}
      />
    </>
  );
}

function WhatChanged() {
  return (
    <>
      <Analogy>Same front door, new locks. The steps look familiar; what you send with each one changes.</Analogy>
      <DataTable
        head={['', 'Legacy (pre-FAPI)', 'FAPI 2.0']}
        rows={[
          ['Starting the flow', 'Parameters in the browser URL', 'PAR first; URL carries only client_id + request_uri'],
          ['PKCE', 'Optional', 'Required'],
          ['Proof of possession', '—', 'DPoP on PAR, token and userinfo requests'],
          ['ID token', 'Signed', 'Signed and always encrypted (JWE): you need an enc key in your JWKS'],
          [<code>sub</code>, 'Included NRIC/FIN', 'User UUID only; identity in sub_attributes (with the user.identity scope)'],
          ['Myinfo data', 'Myinfo Get Person API (v3/v4)', 'userinfo endpoint; data under person_info'],
          ['Redirect URLs', 'Custom schemes allowed', 'https only; Universal Links / App Links on mobile'],
          [<code>amr</code>, <code>sms, fv</code>, <code>otp-sms, face</code> /* and lists every factor used */],
        ]}
      />
    </>
  );
}

const CHECKLIST: readonly ChecklistItem[] = [
  { id: 'jwks', label: 'Publish a JWKS with a signing key and an encryption key', detail: 'EC keys (ES256 for signing). Host it on an https URL and register it in the Singpass Developer Portal.' },
  { id: 'library', label: 'Pick an OpenID-certified client library that supports PAR and DPoP', detail: 'Hand-rolling DPoP and JWE is where bugs hide.' },
  { id: 'par', label: 'Send the authorization request via PAR', detail: 'Redirect with only client_id and request_uri.' },
  { id: 'pkce', label: 'Use PKCE (S256) on every sign-in' },
  { id: 'assertion', label: 'Authenticate with a client assertion on PAR and token requests', detail: 'Short-lived, unique jti, signed by your JWKS signing key.' },
  { id: 'dpop', label: 'Add DPoP proofs to PAR, token and userinfo requests', detail: 'Keep one DPoP key per session; handle the DPoP-Nonce retry if the server asks for one.' },
  { id: 'jwe', label: 'Decrypt the ID token, then verify signature, iss, aud, exp and nonce' },
  { id: 'sub', label: 'Store the UUID sub as the user key; request user.identity only if you need NRIC/FIN' },
  { id: 'redirect', label: 'Use https redirect URLs (Universal Links / App Links for mobile)' },
  { id: 'errors', label: 'Handle error responses at the redirect URL', detail: 'error, error_description and state arrive as query parameters.' },
  { id: 'acr', label: 'Read acr for assurance level instead of mapping amr values' },
  { id: 'myinfo', label: 'Myinfo: one purpose per v5 app; read data from person_info in the decrypted userinfo' },
  { id: 'staging', label: 'Test end to end in staging with the test profiles, then switch production' },
];

function Migration() {
  return (
    <>
      <p className="muted">Ticks are saved in this browser, so you can work through it over several days.</p>
      <Checklist storageKey="singpass-fapi2" items={CHECKLIST} />
    </>
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · client assertion (jose)"
        code={`
          import { SignJWT, importJWK } from 'jose';

          const signingKey = await importJWK(PRIVATE_SIGNING_JWK, 'ES256');

          const clientAssertion = await new SignJWT({})
            .setProtectedHeader({ alg: 'ES256', kid: PRIVATE_SIGNING_JWK.kid, typ: 'JWT' })
            .setIssuer(CLIENT_ID)
            .setSubject(CLIENT_ID)
            .setAudience(SINGPASS_ISSUER)       // check the exact audience in the Singpass docs
            .setIssuedAt()
            .setExpirationTime('2m')            // keep it short-lived
            .setJti(crypto.randomUUID())
            .sign(signingKey);
        `}
      />
      <CodeBlock
        label="TypeScript · DPoP proof (jose)"
        code={`
          import { SignJWT, exportJWK, generateKeyPair, base64url } from 'jose';

          // One key pair per user session, kept server-side
          const { publicKey, privateKey } = await generateKeyPair('ES256');
          const publicJwk = await exportJWK(publicKey);

          async function dpopProof(method: string, url: string, accessToken?: string) {
            const claims: Record<string, unknown> = { htm: method, htu: url };
            if (accessToken) {
              // ath: hash of the access token, for calls that use it (e.g. userinfo)
              const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(accessToken));
              claims.ath = base64url.encode(new Uint8Array(hash));
            }
            return new SignJWT(claims)
              .setProtectedHeader({ typ: 'dpop+jwt', alg: 'ES256', jwk: publicJwk })
              .setIssuedAt()
              .setJti(crypto.randomUUID())
              .sign(privateKey);
          }
        `}
      />
      <CodeBlock
        label="HTTP · the pushed authorization request"
        code={`
          POST <pushed_authorization_request_endpoint from discovery>
          Content-Type: application/x-www-form-urlencoded
          DPoP: eyJ0eXAiOiJkcG9wK2p3dCIs…

          client_id=your-client-id
          &client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer
          &client_assertion=eyJhbGciOiJFUzI1NiIs…
          &response_type=code
          &scope=openid user.identity name
          &redirect_uri=https://app.example.gov.sg/callback
          &state=Xy8Q2m&nonce=4fT9kL
          &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256
        `}
      />
      <Callout title="Always Read Endpoints From Discovery">
        <p>
          Fetch <code>/.well-known/openid-configuration</code> and use the endpoints and JWKS URL it lists, rather than
          hard-coding paths.
        </p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Treating sub as the NRIC', severity: 'Critical', like: 'Filing people by their queue number instead of their ID.', fix: 'sub is a UUID now. Use sub_attributes (user.identity scope) for NRIC/FIN.' },
  { name: 'Private keys in the frontend', severity: 'Critical', like: 'Handing your official seal to every visitor.', fix: 'Client assertions, DPoP and decryption all happen on your backend.' },
  { name: 'Skipping ID token checks after decrypting', severity: 'High', like: 'Opening the sealed envelope and not checking the stamp inside.', fix: 'Decrypt, then verify signature, iss, aud, exp and nonce.' },
  { name: 'Reusing client assertions', severity: 'High', like: 'Photocopying a one-time letter of introduction.', fix: 'New jti and a short expiry for every request.' },
  { name: 'Mapping old amr values', severity: 'Medium', like: 'Still looking for “fv” after the form was renamed “face”.', fix: 'Read acr for assurance level.' },
  { name: 'Hard-coding endpoints', severity: 'Medium', like: 'Driving to the old office address from memory.', fix: 'Read them from the discovery document.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.developer.singpass.gov.sg/docs" target="_blank" rel="noreferrer">Singpass Developer Docs</a>, 'The integration guide, test profiles and user-journey templates'],
        [<a href="https://docs.developer.singpass.gov.sg/docs/technical-specifications/changelog" target="_blank" rel="noreferrer">FAPI 2.0 Changelog</a>, 'Every change from the legacy API, in one page'],
        [<a href="https://docs.corppass.gov.sg/" target="_blank" rel="noreferrer">Corppass Developer Docs</a>, 'Corppass and Myinfo Business on FAPI 2.0'],
        [<a href="https://openid.net/specs/fapi-security-profile-2_0-final.html" target="_blank" rel="noreferrer">FAPI 2.0 Security Profile</a>, 'The underlying OpenID Foundation spec'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9449" target="_blank" rel="noreferrer">RFC 9449 (DPoP)</a>, 'How proof-of-possession tokens work'],
      ]}
    />
  );
}

const singpass: Topic = {
  id: 'singpass',
  title: 'Singpass & Myinfo (FAPI 2.0)',
  shortTitle: 'Singpass & Myinfo',
  badge: { text: 'SP', color: '#e4002b' },
  group: 'Singapore GovTech',
  summary: 'Integrating Singpass Login and Myinfo on the FAPI 2.0 profile, with a migration checklist.',
  updated: 'December 2026',
  sections: [
    { id: 'front-door', title: 'The National Front Door', summary: 'Login, Myinfo and Corppass, and the deadlines.', keywords: 'singpass myinfo corppass what is ndi national digital identity deadline fapi 2.0', Content: FrontDoor },
    { id: 'flow', title: 'The FAPI 2.0 Flow', summary: 'PAR, PKCE, DPoP and encrypted tokens, step by step.', keywords: 'flow par pushed authorization request pkce dpop client assertion private_key_jwt token userinfo jwe', Content: Flow },
    { id: 'what-changed', title: 'Legacy vs FAPI 2.0', summary: 'What you send differently now.', keywords: 'migration changes legacy fapi sub uuid sub_attributes user.identity amr acr redirect universal links', Content: WhatChanged },
    { id: 'migration', title: 'Migration Checklist', summary: 'Tick it off before 31 December 2026.', keywords: 'checklist migrate migration steps jwks', Content: Migration },
    { id: 'recipes', title: 'Code Recipes', summary: 'Client assertion, DPoP proof and the PAR request.', keywords: 'code example jose client assertion dpop proof par request typescript node', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways integrations go wrong.', keywords: 'mistakes sub nric private key amr endpoints', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official docs and specs.', keywords: 'links singpass docs corppass fapi rfc 9449', Content: Reading },
  ],
};

export default singpass;
