/** Topic: SAML 2.0 single sign-on. */
import {
  Analogy,
  Callout,
  CheckGates,
  CodeBlock,
  DataTable,
  FlowStepper,
  Glossary,
  MistakeGrid,
  type FlowStep,
  type Gate,
  type GateScenario,
  type Lane,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';

function Passport() {
  return (
    <>
      <Analogy>
        SAML is a passport. A trusted government (the Identity Provider) issues a signed document about you; the
        border guard (the app) never asks for your password, only checks the passport is genuine, unexpired and meant
        for this border.
      </Analogy>
      <Glossary
        items={[
          ['IdP', 'Identity Provider: where people sign in. Okta, Microsoft Entra ID, Google Workspace.'],
          ['SP', 'Service Provider: the app that trusts the IdP. Your app.'],
          ['Assertion', 'The signed XML passport: who you are, your attributes, valid when and for whom.'],
          ['ACS URL', 'Assertion Consumer Service: the app URL that receives the assertion.'],
          ['Metadata', 'An XML file each side shares: URLs, entity ID and signing certificate.'],
          ['Entity ID', 'Each side’s unique name, usually a URL.'],
        ]}
      />
    </>
  );
}

const LANES: readonly Lane[] = [
  { id: 'you', label: 'You' },
  { id: 'sp', label: 'App (SP)' },
  { id: 'idp', label: 'IdP' },
];

const STEPS: readonly FlowStep[] = [
  { from: 'you', to: 'sp', label: 'GET /dashboard', title: 'You Open the App', text: 'You’re not signed in, so the app needs someone to vouch for you.' },
  { from: 'sp', to: 'idp', label: '302 → IdP ?SAMLRequest=…&RelayState=…', title: 'App Sends You to the IdP', text: 'Your browser carries an AuthnRequest to the company’s IdP. RelayState remembers where you were going.' },
  { from: 'idp', to: 'idp', label: 'Sign in (once for every app)', title: 'You Sign In at the IdP', text: 'Password, MFA, whatever the company requires. If you already signed in today, this is skipped: that’s single sign-on.', colour: 'purple' },
  { from: 'idp', to: 'you', label: 'HTML form with SAMLResponse', title: 'The IdP Issues the Passport', text: 'The IdP returns a page with a hidden form holding the signed assertion, which submits itself straight away.', colour: 'orange' },
  { from: 'you', to: 'sp', label: 'POST /acs  SAMLResponse=PHNhbWxwOl…', title: 'Browser Posts It to the App', text: 'The assertion travels through your browser to the app’s ACS URL. Base64-encoded XML, not encrypted by default.', colour: 'orange' },
  { from: 'sp', to: 'sp', label: 'Check signature, audience, time, InResponseTo', title: 'App Checks the Passport', text: 'Is it signed by our IdP’s certificate? Meant for us? Still valid? A reply to a request we actually sent?', colour: 'green' },
  { from: 'sp', to: 'you', label: 'Set-Cookie: session=…  → /dashboard', title: 'You’re In', text: 'The app starts its own session and sends you back to the page you wanted (from RelayState).', colour: 'green' },
];

function Flow() {
  return (
    <>
      <FlowStepper lanes={LANES} steps={STEPS} />
      <p className="muted">
        This is SP-initiated. In IdP-initiated sign-in you click the app’s tile in your company portal and the flow
        starts at step 4. It’s convenient, but there’s no request to match, so it’s easier to abuse.
      </p>
    </>
  );
}

function Assertion() {
  return (
    <>
      <Analogy>The passport’s pages: who issued it, the stamp, whose it is, valid dates, which border, and extra details.</Analogy>
      <CodeBlock
        label="XML · a SAML assertion (trimmed)"
        code={`
          <saml:Assertion ID="_a7f3" IssueInstant="2026-12-03T13:00:00Z">
            <saml:Issuer>https://idp.company.com</saml:Issuer>          ← who issued it
            <ds:Signature>…</ds:Signature>                              ← the stamp
            <saml:Subject>
              <saml:NameID>ana@company.com</saml:NameID>                ← who it’s about
              <saml:SubjectConfirmationData InResponseTo="_req42"
                   Recipient="https://app.example.com/acs"/>
            </saml:Subject>
            <saml:Conditions NotBefore="2026-12-03T12:59:00Z"
                             NotOnOrAfter="2026-12-03T13:05:00Z">        ← valid dates
              <saml:AudienceRestriction>
                <saml:Audience>https://app.example.com</saml:Audience>  ← which border
              </saml:AudienceRestriction>
            </saml:Conditions>
            <saml:AttributeStatement>
              <saml:Attribute Name="department"><saml:AttributeValue>Finance</saml:AttributeValue></saml:Attribute>
            </saml:AttributeStatement>
          </saml:Assertion>
        `}
      />
    </>
  );
}

const GATES: readonly Gate[] = [
  { name: 'Signature', asks: 'Signed by our IdP’s certificate?' },
  { name: 'Signed Part', asks: 'Are we reading the signed element?' },
  { name: 'Issuer', asks: 'Our IdP?' },
  { name: 'Audience', asks: 'Meant for this app?' },
  { name: 'Time', asks: 'Within NotBefore / NotOnOrAfter?' },
  { name: 'Replay', asks: 'Answers our request, first use?' },
];

type Scenario = 'valid' | 'unsigned' | 'wrapping' | 'audience' | 'expired' | 'replay';

const SCENARIOS: Record<Scenario, GateScenario> = {
  valid: { label: 'Valid', item: 'signed · audience: app.example.com · 2 min old', failsAt: null, reason: 'Signed in.' },
  unsigned: { label: 'Unsigned', item: 'no <Signature> element', failsAt: 0, reason: 'Unsigned assertions must be refused.' },
  wrapping: { label: 'Wrapped', item: 'signed assertion hidden; a second, fake one added', failsAt: 1, reason: 'Signature wrapping: the signed part isn’t the part being read.' },
  audience: { label: 'Wrong App', item: 'audience: other-app.example.com', failsAt: 3, reason: 'This passport is for a different app.' },
  expired: { label: 'Expired', item: 'NotOnOrAfter: 1 hour ago', failsAt: 4, reason: 'Assertions live minutes, not hours.' },
  replay: { label: 'Replayed', item: 'same assertion ID used yesterday', failsAt: 5, reason: 'Already used once: cache assertion IDs until they expire.' },
};

function Checks() {
  return (
    <>
      <Analogy>The border guard’s checklist. Skip one line and a forged passport walks through.</Analogy>
      <CheckGates label="Assertion to check" itemLabel="Assertion" gates={GATES} scenarios={SCENARIOS} initial="valid" />
    </>
  );
}

function VsOidc() {
  return (
    <DataTable
      head={['', 'SAML 2.0', 'OpenID Connect']}
      rows={[
        ['Format', 'Signed XML', 'Signed JSON (JWT)'],
        ['Since', '2005', '2014'],
        ['Travels via', 'Browser form POST', 'Redirects and back-channel calls'],
        ['Mobile apps and APIs', '✕ Awkward', '✓ Built for it'],
        ['Where you meet it', 'Enterprise SSO: Okta, Entra ID, Workday', 'Consumer and modern apps, plus enterprise'],
        ['Pick it when', 'A customer’s IdP only speaks SAML', 'You have the choice'],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Hand-written XML signature checks', severity: 'Critical', like: 'Checking the stamp on one page and reading the name from another.', fix: 'Use a maintained SAML library; never parse and verify yourself.' },
  { name: 'Accepting unsigned assertions', severity: 'Critical', like: 'Letting in anyone holding a passport-shaped piece of paper.', fix: 'Require a valid signature on every response or assertion.' },
  { name: 'XML external entities (XXE)', severity: 'High', like: 'A passport that says “see attached” and makes the guard fetch files.', fix: 'Disable DTDs and external entities in the XML parser.' },
  { name: 'No audience or time checks', severity: 'High', like: 'Accepting another country’s passport, or one that expired last year.', fix: 'Check Audience, Recipient, NotBefore and NotOnOrAfter.' },
  { name: 'No replay protection', severity: 'Medium', like: 'Reusing yesterday’s boarding pass.', fix: 'Check InResponseTo and cache assertion IDs until they expire.' },
  { name: 'Ignoring certificate rotation', severity: 'Medium', like: 'Only recognising the old passport design.', fix: 'Refresh IdP metadata; allow two certificates during a rollover.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · Node (@node-saml/node-saml)"
        code={`
          import { SAML } from '@node-saml/node-saml';

          const saml = new SAML({
            entryPoint: 'https://idp.company.com/sso',     // from the IdP's metadata
            issuer: 'https://app.example.com',              // our entity ID
            callbackUrl: 'https://app.example.com/acs',     // our ACS URL
            idpCert: process.env.IDP_SIGNING_CERT!,         // the IdP's signing certificate
            audience: 'https://app.example.com',
            wantAssertionsSigned: true,
            validateInResponseTo: 'always',
          });

          // POST /acs
          const { profile } = await saml.validatePostResponseAsync(req.body);
        `}
      />
      <Callout title="Setting Up With a Customer">
        <p>Swap metadata: send them your entity ID and ACS URL; get their SSO URL and signing certificate. Test with a non-admin account first.</p>
      </Callout>
    </>
  );
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP SAML Security</a>, 'Every check, and the attacks they prevent'],
        [<a href="https://www.samltool.com/" target="_blank" rel="noreferrer">SAML Tool</a>, 'Decode and inspect SAML messages'],
        [<a href="https://docs.oasis-open.org/security/saml/v2.0/" target="_blank" rel="noreferrer">SAML 2.0 Specs</a>, 'The OASIS standard'],
      ]}
    />
  );
}

const saml: Topic = {
  id: 'saml',
  title: 'SAML',
  badge: { text: 'SA', color: '#5e5ce6' },
  group: 'Security',
  summary: 'Enterprise single sign-on with signed XML assertions.',
  updated: 'December 2026',
  sections: [
    { id: 'passport', title: 'The Passport', summary: 'IdPs, SPs and assertions.', keywords: 'saml what is sso single sign-on idp sp identity provider service provider assertion metadata entity id acs', Content: Passport },
    { id: 'flow', title: 'The Sign-In Flow', summary: 'SP-initiated SSO, one message at a time.', keywords: 'flow sp-initiated idp-initiated authnrequest samlresponse relaystate post binding redirect', Content: Flow },
    { id: 'assertion', title: 'Inside an Assertion', summary: 'The pages of the passport.', keywords: 'assertion xml issuer signature nameid conditions audience attribute', Content: Assertion },
    { id: 'checks', title: 'The Guard’s Checklist', summary: 'What the app must check, and what each check stops.', keywords: 'validate signature wrapping audience notonorafter replay inresponseto checks', Content: Checks },
    { id: 'vs-oidc', title: 'SAML vs OpenID Connect', summary: 'Same job, different eras.', keywords: 'saml vs oidc openid connect comparison difference', Content: VsOidc },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways SAML gets broken.', keywords: 'mistakes xxe signature wrapping unsigned replay certificate rotation', Content: Mistakes },
    { id: 'recipes', title: 'Code Recipe', summary: 'Validating responses in Node.', keywords: 'code example node node-saml passport validate', Content: Recipes },
    { id: 'reading', title: 'Further Reading', summary: 'OWASP, a decoder and the spec.', keywords: 'links owasp saml tool oasis spec', Content: Reading },
  ],
};

export default saml;
