/** Topic: HTTPS and TLS. */
import {
  Analogy,
  Callout,
  CheckGates,
  CodeBlock,
  DataTable,
  FlowStepper,
  MistakeGrid,
  type FlowStep,
  type Gate,
  type GateScenario,
  type Lane,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';
import { PaintMixing } from './PaintMixing';

function Protects() {
  return (
    <>
      <Analogy>
        HTTPS is a sealed, tamper-proof envelope handed to someone whose ID you’ve checked. The postman still sees
        the address on the outside.
      </Analogy>
      <DataTable
        head={['', 'Protected by HTTPS?', 'Like']}
        rows={[
          ['Page contents, cookies, form data', '✓ Encrypted', 'The letter inside the envelope'],
          ['Changes in transit', '✓ Detected', 'A tamper-evident seal'],
          ['Which server you reached', '✓ Proven by its certificate', 'Checking their ID'],
          ['The full URL path and query', '✓ Encrypted', 'Written on the letter, not the envelope'],
          ['The domain name', '✕ Visible (SNI, DNS)', 'The address on the envelope'],
          ['That the site is honest', '✕ No', 'A sealed envelope can still hold a scam'],
        ]}
      />
    </>
  );
}

function KeyExchange() {
  return (
    <>
      <Analogy>Two people agree a secret by mixing paint in front of an eavesdropper, without ever sending the secret.</Analogy>
      <PaintMixing />
      <p className="muted">
        In real TLS the paints are huge numbers and “mixing” is elliptic-curve maths (X25519): easy forwards, practically
        impossible backwards. A fresh mix per connection gives <strong>forward secrecy</strong>: stealing the server’s
        key later can’t decrypt old traffic.
      </p>
    </>
  );
}

const LANES: readonly Lane[] = [
  { id: 'browser', label: 'Browser' },
  { id: 'server', label: 'Server' },
];

const HANDSHAKE: readonly FlowStep[] = [
  { from: 'browser', to: 'server', label: 'ClientHello: TLS 1.3, ciphers, key share', title: 'Hello, Here’s My Paint', text: 'The browser lists what it supports and sends its key-exchange mixture straight away, betting on what the server will pick.' },
  { from: 'server', to: 'browser', label: 'ServerHello: chosen cipher, key share', title: 'Hello, Here’s Mine', text: 'The server picks a cipher and sends its mixture. Both can now compute the shared secret; everything after this is encrypted.', colour: 'purple' },
  { from: 'server', to: 'browser', label: 'Certificate + CertificateVerify', title: 'Here’s My ID', text: 'The certificate says who the server is. CertificateVerify signs the conversation so far, proving it holds the certificate’s private key.', colour: 'purple' },
  { from: 'server', to: 'browser', label: 'Finished', title: 'Checksum of Everything', text: 'A checksum over the whole handshake, so a meddler in the middle can’t have changed anything unnoticed.', colour: 'purple' },
  { from: 'browser', to: 'browser', label: 'Check certificate chain, hostname, dates', title: 'Browser Checks the ID', text: 'Signed by a trusted authority? For this hostname? Not expired? Otherwise: the full-page warning.', colour: 'orange' },
  { from: 'browser', to: 'server', label: 'Finished + GET /', title: 'Done in One Round Trip', text: 'The browser sends its own checksum and its first request together. TLS 1.3 needs one round trip (1-RTT), half of TLS 1.2.', colour: 'green' },
  { from: 'server', to: 'browser', label: '200 OK', title: 'Encrypted Conversation', text: 'Pages, cookies and form data all travel encrypted with keys derived from the shared secret.', colour: 'green' },
];

function Handshake() {
  return (
    <>
      <FlowStepper lanes={LANES} steps={HANDSHAKE} />
      <p className="muted">From step 3 on, every message is encrypted.</p>
    </>
  );
}

const CERT_GATES: readonly Gate[] = [
  { name: 'Chain', asks: 'Signed by a CA the device trusts?' },
  { name: 'Hostname', asks: 'Issued for this exact domain?' },
  { name: 'Dates', asks: 'Valid right now?' },
  { name: 'Revocation', asks: 'Not cancelled early?' },
  { name: 'Key Proof', asks: 'Server holds the private key?' },
];

type CertScenario = 'valid' | 'self' | 'host' | 'expired' | 'stolen';

const CERT_SCENARIOS: Record<CertScenario, GateScenario> = {
  valid: { label: 'Valid', item: 'example.com · Let’s Encrypt · 60 days left', failsAt: null, reason: 'Padlock shown.' },
  self: { label: 'Self-Signed', item: 'example.com · signed by itself', failsAt: 0, reason: 'No trusted authority vouches for it.' },
  host: { label: 'Wrong Host', item: 'issued for www.other.com', failsAt: 1, reason: 'A real ID, but for someone else.' },
  expired: { label: 'Expired', item: 'example.com · expired 3 days ago', failsAt: 2, reason: 'Renewal didn’t run.' },
  stolen: { label: 'Copied Cert', item: 'attacker replays the real certificate', failsAt: 4, reason: 'Certificates are public; without the private key they can’t sign CertificateVerify.' },
};

function Certificates() {
  return (
    <>
      <Analogy>
        A certificate is an ID card. Certificate Authorities are the passport offices your device already trusts, and
        a chain is “this office was authorised by that government”.
      </Analogy>
      <CheckGates label="Certificate to check" itemLabel="Certificate" gates={CERT_GATES} scenarios={CERT_SCENARIOS} initial="valid" />
    </>
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="Terminal · free certificate with Let’s Encrypt"
        code={`
          sudo certbot --nginx -d example.com -d www.example.com
          # renews automatically; check with:
          sudo certbot renew --dry-run
        `}
      />
      <CodeBlock
        label="nginx · modern TLS (Mozilla “intermediate”)"
        code={`
          server {
            listen 80;
            return 301 https://$host$request_uri;               # always upgrade
          }

          server {
            listen 443 ssl;
            http2 on;
            ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
            ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
            ssl_protocols TLSv1.2 TLSv1.3;
            add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
          }
        `}
      />
      <CodeBlock
        label="Terminal · inspect a site’s certificate"
        code={`
          openssl s_client -connect example.com:443 -servername example.com </dev/null \\
            | openssl x509 -noout -subject -issuer -dates
        `}
      />
      <Callout title="Easiest Option">
        <p>Servers like Caddy, and most hosting platforms, get and renew certificates for you automatically.</p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Turning off certificate checks', severity: 'Critical', like: 'Accepting any ID at the door because checking was annoying.', fix: 'Never ship verify=False or rejectUnauthorized: false; fix the chain instead.' },
  { name: 'Private key in the repo', severity: 'Critical', like: 'Taping the safe’s key to the safe.', fix: 'Keep keys in a secrets store; rotate if exposed.' },
  { name: 'No HSTS', severity: 'High', like: 'Letting the first letter go in an open envelope, where it can be swapped.', fix: 'Send Strict-Transport-Security and redirect HTTP to HTTPS.' },
  { name: 'Mixed content', severity: 'Medium', like: 'A sealed envelope with a postcard stapled to it.', fix: 'Load every script, image and API over https://.' },
  { name: 'Manual renewals', severity: 'Medium', like: 'Remembering your passport expiry date by heart.', fix: 'Automate renewal and alert well before expiry.' },
  { name: 'Old TLS versions', severity: 'Medium', like: 'Still accepting IDs from a country that no longer exists.', fix: 'Allow TLS 1.2 and 1.3 only.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://tls13.xargs.org/" target="_blank" rel="noreferrer">The Illustrated TLS 1.3 Connection</a>, 'Every byte of a real handshake, explained'],
        [<a href="https://ssl-config.mozilla.org/" target="_blank" rel="noreferrer">Mozilla SSL Config Generator</a>, 'Copy-ready server configs'],
        [<a href="https://www.ssllabs.com/ssltest/" target="_blank" rel="noreferrer">SSL Labs Server Test</a>, 'Grade your site’s HTTPS setup'],
        [<a href="https://letsencrypt.org/how-it-works/" target="_blank" rel="noreferrer">How Let’s Encrypt Works</a>, 'How free certificates are issued'],
      ]}
    />
  );
}

const tls: Topic = {
  id: 'tls',
  title: 'HTTPS & TLS',
  badge: { text: 'TLS', color: '#ffcc00' },
  group: 'Security',
  summary: 'How the padlock works: key exchange, certificates and the TLS 1.3 handshake.',
  updated: 'December 2026',
  sections: [
    { id: 'protects', title: 'The Sealed Envelope', summary: 'What HTTPS protects, and what it doesn’t.', keywords: 'https tls ssl what is protects encryption integrity sni domain visible', Content: Protects },
    { id: 'key-exchange', title: 'Mixing a Secret in Public', summary: 'Diffie-Hellman with paint.', keywords: 'diffie-hellman key exchange paint ecdhe x25519 forward secrecy', Content: KeyExchange },
    { id: 'handshake', title: 'The TLS 1.3 Handshake', summary: 'One round trip, message by message.', keywords: 'handshake clienthello serverhello certificate certificateverify finished 1-rtt tls 1.3', Content: Handshake },
    { id: 'certificates', title: 'Certificates', summary: 'What the browser checks before showing the padlock.', keywords: 'certificate ca chain hostname expired self-signed revoked trust', Content: Certificates },
    { id: 'recipes', title: 'Recipes', summary: 'Let’s Encrypt, nginx and openssl.', keywords: 'certbot lets encrypt nginx config hsts openssl s_client caddy', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways HTTPS gets weakened.', keywords: 'mistakes verify false hsts mixed content renewal tls 1.0', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'A byte-by-byte guide and config tools.', keywords: 'links ssl labs mozilla config illustrated tls', Content: Reading },
  ],
};

export default tls;
