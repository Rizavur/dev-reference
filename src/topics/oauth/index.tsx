/** Topic: OAuth 2.0 and OpenID Connect. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { AuthCodeFlow } from './AuthCodeFlow';

function ValetKey() {
  return (
    <>
      <Analogy>
        OAuth is a valet key: it lets the app drive your car, but not open the boot, and you can cancel it any time.
        OpenID Connect adds an ID card: it also tells the app who you are.
      </Analogy>
      <DataTable
        head={['', 'Give the App Your Password', 'OAuth 2.0', 'OpenID Connect']}
        rows={[
          ['App learns your password', '✕ Yes', '✓ No', '✓ No'],
          ['Access is limited (scopes)', '✕ Everything', '✓ Only what you allow', '✓ Only what you allow'],
          ['You can revoke just this app', '✕ Change password', '✓ Yes', '✓ Yes'],
          ['App learns who you are', '—', '✕ Not by itself', '✓ ID token'],
          ['Answers the question', '—', '“What may this app do?”', '“Who is this person?”'],
        ]}
      />
    </>
  );
}

function Flow() {
  return (
    <>
      <AuthCodeFlow />
      <Callout title="Try It">
        <p>
          Go to step 4 and let an attacker steal the code, with PKCE on, then off. PKCE is why public apps (SPAs,
          mobile) can use this flow safely.
        </p>
      </Callout>
    </>
  );
}

function WhichFlow() {
  return (
    <>
      <Analogy>Different doors for different visitors: people, machines, and devices without a keyboard.</Analogy>
      <DataTable
        head={['Situation', 'Use', 'Notes']}
        rows={[
          ['A person signs in (web, SPA, mobile, desktop)', 'Authorization Code + PKCE', 'The default for everything with a user'],
          ['Server talks to server, no user', 'Client Credentials', 'The app is the user; keep the secret server-side'],
          ['TV, CLI or device with no browser', 'Device Authorization', 'Shows a short code to enter on your phone'],
          ['Keep a session going', 'Refresh Token', 'Rotate it on every use'],
          ['Tokens straight in the URL', <s>Implicit</s>, 'Removed in OAuth 2.1: tokens leak in URLs'],
          ['App collects your password', <s>Password grant</s>, 'Removed in OAuth 2.1: defeats the point'],
        ]}
      />
    </>
  );
}

function Scopes() {
  return (
    <>
      <Analogy>Scopes are the valet key’s limits: “drive, but not the boot, and not past 50 km”.</Analogy>
      <DataTable
        head={['Scope', 'Lets the App']}
        rows={[
          [<code>openid</code>, 'Get an ID token (turns on OpenID Connect)'],
          [<code>profile email</code>, 'Read your name, picture and email'],
          [<code>offline_access</code>, 'Get a refresh token to act while you’re away'],
          [<code>orders:read</code>, 'Read orders, a custom API scope'],
          [<code>orders:write</code>, 'Create and change orders'],
        ]}
      />
      <Callout tone="warn" title="Ask for Less">
        <p>Request only the scopes the current screen needs. Long consent lists make people click “Deny”.</p>
      </Callout>
    </>
  );
}

function Oidc() {
  return (
    <>
      <Analogy>The access token is a door pass for the API. The ID token is a name badge for the app.</Analogy>
      <DataTable
        head={['', 'Access Token', 'ID Token']}
        rows={[
          ['Meant for', 'The API', 'The client app'],
          ['Says', 'What the bearer may do', 'Who signed in, when, and how'],
          ['Format', 'Opaque or JWT', 'Always a JWT'],
          ['Send it to APIs?', '✓ Yes', '✕ Never'],
        ]}
      />
      <p className="muted">
        Every OpenID provider publishes its settings at <code>/.well-known/openid-configuration</code>, so libraries
        can configure themselves from the issuer URL.
      </p>
      <CodeBlock
        label="JSON · discovery document (trimmed)"
        code={`
          {
            "issuer": "https://auth.example.com",
            "authorization_endpoint": "https://auth.example.com/authorize",
            "token_endpoint": "https://auth.example.com/oauth/token",
            "jwks_uri": "https://auth.example.com/.well-known/jwks.json",
            "code_challenge_methods_supported": ["S256"]
          }
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'No PKCE', severity: 'Critical', like: 'Mailing a cheque anyone can cash: whoever grabs the code gets the tokens.', fix: 'Always use PKCE with S256, even for server apps.' },
  { name: 'Loose redirect URIs', severity: 'Critical', like: 'Telling the courier “deliver to any house on this street”.', fix: 'Register exact redirect URIs; no wildcards.' },
  { name: 'No state check', severity: 'High', like: 'Accepting any parcel at your door, even ones you never ordered.', fix: 'Send a random state and compare it on return.' },
  { name: 'Using the ID token on APIs', severity: 'High', like: 'Showing your name badge at the vault instead of a pass.', fix: 'APIs accept access tokens only, and check aud.' },
  { name: 'Implicit or password grant', severity: 'High', like: 'Shouting the door code across the street.', fix: 'Use Authorization Code + PKCE instead.' },
  { name: 'Asking for every scope', severity: 'Medium', like: 'Asking for the house keys to water one plant.', fix: 'Request the minimum, and more later when needed.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · make a PKCE pair (browser or Node)"
        code={`
          const base64Url = (bytes: Uint8Array) =>
            btoa(String.fromCharCode(...bytes)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');

          const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
          const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
          const challenge = base64Url(new Uint8Array(digest));
        `}
      />
      <CodeBlock
        label="HTTP · 1. send the user to sign in"
        code={`
          GET https://auth.example.com/authorize
            ?response_type=code
            &client_id=my-app
            &redirect_uri=https://app.example.com/callback
            &scope=openid profile orders:read
            &state=Xy8Q2m
            &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
            &code_challenge_method=S256
        `}
      />
      <CodeBlock
        label="HTTP · 2. swap the code for tokens"
        code={`
          POST https://auth.example.com/oauth/token
          Content-Type: application/x-www-form-urlencoded

          grant_type=authorization_code
          &code=SplxlOBeZQQYbYS6WxSbIA
          &redirect_uri=https://app.example.com/callback
          &client_id=my-app
          &code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
        `}
      />
      <Callout title="Use a Certified Library">
        <p>
          Prefer an OpenID-certified client library (such as <code>openid-client</code> for Node or{' '}
          <code>oauth4webapi</code> for browsers) over hand-written flows.
        </p>
      </Callout>
    </>
  );
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://oauth.net/2.1/" target="_blank" rel="noreferrer">OAuth 2.1</a>, 'Today’s OAuth in one document: PKCE everywhere, no implicit flow'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9700" target="_blank" rel="noreferrer">RFC 9700</a>, 'OAuth 2.0 Security Best Current Practice'],
        [<a href="https://www.oauth.com/playground/" target="_blank" rel="noreferrer">OAuth Playground</a>, 'Walk through each flow against a real server'],
        [<a href="https://openid.net/developers/how-connect-works/" target="_blank" rel="noreferrer">How OpenID Connect Works</a>, 'The official overview'],
      ]}
    />
  );
}

const oauth: Topic = {
  id: 'oauth',
  title: 'OAuth 2.0 & OpenID Connect',
  shortTitle: 'OAuth & OIDC',
  badge: { text: 'OA', color: '#0a84ff' },
  group: 'Security',
  summary: 'Letting an app act for you without your password, and knowing who signed in.',
  updated: 'December 2026',
  sections: [
    { id: 'valet-key', title: 'The Valet Key', summary: 'What OAuth and OpenID Connect each solve.', keywords: 'oauth oidc openid connect what is password delegation authorization authentication', Content: ValetKey },
    { id: 'flow', title: 'The Sign-In Flow', summary: 'Authorization Code + PKCE, one message at a time.', keywords: 'authorization code flow pkce code verifier challenge redirect callback state token endpoint', Content: Flow },
    { id: 'which-flow', title: 'Which Flow to Use', summary: 'People, machines and devices without a keyboard.', keywords: 'grant type client credentials device code refresh implicit password deprecated oauth 2.1', Content: WhichFlow },
    { id: 'scopes', title: 'Scopes and Consent', summary: 'The limits on the valet key.', keywords: 'scope consent openid profile email offline_access permissions', Content: Scopes },
    { id: 'oidc', title: 'OpenID Connect', summary: 'ID tokens vs access tokens, and discovery.', keywords: 'oidc id token access token userinfo discovery well-known openid-configuration', Content: Oidc },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six classic mistakes, each in one line.', keywords: 'security mistakes redirect uri state csrf pkce implicit', Content: Mistakes },
    { id: 'recipes', title: 'Code Recipes', summary: 'PKCE in TypeScript, and the two HTTP requests.', keywords: 'code example pkce typescript http request authorize token', Content: Recipes },
    { id: 'reading', title: 'Further Reading', summary: 'Specs and a playground.', keywords: 'links rfc spec oauth 2.1 playground', Content: Reading },
  ],
};

export default oauth;
