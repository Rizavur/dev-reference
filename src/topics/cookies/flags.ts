/**
 * Which cookie attributes stop which attack. Each attack says what would block it;
 * `outcome` reports whether the session cookie survives.
 */

export interface Flags {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'None' | 'Lax' | 'Strict';
  /** Persistent (Max-Age set) or a session cookie that dies with the browser. */
  maxAge: boolean;
}

export type AttackId = 'xss' | 'http' | 'csrf' | 'link' | 'close';

export interface Attack {
  id: AttackId;
  name: string;
  scenario: string;
}

export const ATTACKS: readonly Attack[] = [
  { id: 'xss', name: 'XSS steals it', scenario: 'An injected script runs document.cookie and sends the result to evil.com' },
  { id: 'http', name: 'Sniffed on Wi-Fi', scenario: 'A page loads http://shop.acme.sg (no S) on café Wi-Fi' },
  { id: 'csrf', name: 'CSRF form post', scenario: 'evil.com auto-submits a form: POST shop.acme.sg/transfer' },
  { id: 'link', name: 'Link from email', scenario: 'You click a link to shop.acme.sg in your email (a normal GET)' },
  { id: 'close', name: 'Browser closed', scenario: 'You quit the browser and reopen it tomorrow' },
];

export interface Outcome {
  /** True when the outcome is what you want (attack blocked, or the cookie kept where it should be). */
  good: boolean;
  text: string;
}

export function outcome(attack: AttackId, f: Flags): Outcome {
  switch (attack) {
    case 'xss':
      return f.httpOnly
        ? { good: true, text: 'HttpOnly: scripts can’t read the cookie. (The script can still act on the page, so fix the XSS too.)' }
        : { good: false, text: 'Stolen: the attacker can now use your session from anywhere.' };
    case 'http':
      return f.secure
        ? { good: true, text: 'Secure: the cookie is only sent over HTTPS, so nothing to sniff.' }
        : { good: false, text: 'Sent in plain text: anyone on the network can copy it.' };
    case 'csrf':
      return f.sameSite === 'None'
        ? { good: false, text: 'SameSite=None: the browser attaches your cookie, so the transfer runs as you.' }
        : { good: true, text: `SameSite=${f.sameSite}: cross-site POSTs don’t carry the cookie, so the request is anonymous.` };
    case 'link':
      return f.sameSite === 'Strict'
        ? { good: false, text: 'Strict: even top-level links from other sites arrive without the cookie, so you look logged out.' }
        : { good: true, text: `SameSite=${f.sameSite}: top-level navigation keeps the cookie, so you arrive logged in.` };
    case 'close':
      return f.maxAge
        ? { good: true, text: 'Max-Age set: the cookie survives a restart, until it expires.' }
        : { good: false, text: 'No Max-Age: it was a session cookie and is gone. You must log in again.' };
  }
}

/** The Set-Cookie header these flags produce. */
export function header(f: Flags, value = 'sid=abc123'): string {
  return [
    value,
    'Path=/',
    f.maxAge ? 'Max-Age=604800' : null,
    f.httpOnly ? 'HttpOnly' : null,
    f.secure ? 'Secure' : null,
    `SameSite=${f.sameSite}`,
  ]
    .filter((part): part is string => part !== null)
    .join('; ');
}
