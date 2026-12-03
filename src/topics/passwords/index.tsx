/** Topic: storing passwords safely. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { CrackChart } from './CrackChart';
import { SaltDemo } from './SaltDemo';

function Grinder() {
  return (
    <>
      <Analogy>
        Hashing is a meat grinder: easy to grind, impossible to un-grind. To log in, you grind the typed password
        again and compare the mince.
      </Analogy>
      <DataTable
        head={['', 'Encryption', 'Hashing']}
        rows={[
          ['Can be reversed', '✕ Yes, with the key', '✓ No'],
          ['If the key leaks', 'Every password is exposed', 'There is no key'],
          ['Right for passwords', '✕ No', '✓ Yes, with a slow hash'],
        ]}
      />
    </>
  );
}

function Salt() {
  return (
    <>
      <Analogy>Salt is a unique spice for each user: the same password ground with different spice gives different mince.</Analogy>
      <SaltDemo />
      <p className="muted">Salts aren’t secret. They’re stored next to the hash; their job is to make every hash unique.</p>
    </>
  );
}

function Slow() {
  return (
    <>
      <Analogy>
        A slow hash makes every grind take a moment. Nobody notices one login taking 0.1 s, but an attacker trying
        billions of guesses does.
      </Analogy>
      <CrackChart />
    </>
  );
}

function WhatToUse() {
  return (
    <>
      <DataTable
        head={['Algorithm', 'Settings (OWASP minimum)', 'Use When']}
        rows={[
          ['Argon2id', 'm=19 MiB, t=2, p=1', 'First choice for new systems'],
          ['scrypt', 'N=2^17, r=8, p=1', 'Argon2id isn’t available'],
          ['bcrypt', 'cost 10 or more; 72-byte input limit', 'Legacy systems; still fine'],
          ['PBKDF2-HMAC-SHA256', '600,000 iterations', 'FIPS compliance is required'],
          [<s>MD5, SHA-1, SHA-256 alone</s>, '—', 'Never for passwords: far too fast'],
        ]}
      />
      <Callout title="Tune for Your Servers">
        <p>Pick the strongest settings that keep a login around 0.1–0.5 s on your hardware, and raise them as hardware gets faster.</p>
      </Callout>
    </>
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript · Node (argon2 package)"
        code={`
          import argon2 from 'argon2';

          // Sign-up: the salt is generated and stored inside the hash string
          const hash = await argon2.hash(password, { type: argon2.argon2id });

          // Login
          const ok = await argon2.verify(hash, password);

          // Upgrade old hashes when users sign in
          if (ok && argon2.needsRehash(hash)) await saveHash(await argon2.hash(password));
        `}
      />
      <CodeBlock
        label="Python · argon2-cffi"
        code={`
          from argon2 import PasswordHasher

          ph = PasswordHasher()            # Argon2id with sensible defaults
          hash = ph.hash(password)
          ph.verify(hash, password)        # raises VerifyMismatchError if wrong
        `}
      />
      <CodeBlock
        label="What a stored Argon2id hash looks like"
        code={`
          $argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQ$RdescudvJCsgt3ub+b+dWRWJTmaaJObG
           algorithm  ver  settings      salt         hash
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Storing passwords encrypted', severity: 'Critical', like: 'Locking every password in one safe: steal the key, open them all.', fix: 'Hash with Argon2id instead.' },
  { name: 'Fast hashes (MD5, SHA-256)', severity: 'Critical', like: 'A grinder so fast attackers can grind billions of guesses a second.', fix: 'Use a deliberately slow, memory-hard hash.' },
  { name: 'No salt, or one shared salt', severity: 'High', like: 'Everyone’s mince uses the same spice, so one recipe book cracks all.', fix: 'A random salt per password (libraries do this for you).' },
  { name: 'Writing your own scheme', severity: 'High', like: 'Building your own lock for the bank vault.', fix: 'Use a maintained library’s hash and verify functions.' },
  { name: 'Logging passwords', severity: 'High', like: 'Shredding the letter, but photocopying it first.', fix: 'Scrub passwords from logs, errors and analytics.' },
  { name: 'Never upgrading', severity: 'Medium', like: 'Keeping a 2010 lock because it was fine in 2010.', fix: 'Rehash on login when settings or algorithms change.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP Password Storage</a>, 'Current recommended algorithms and settings'],
        [<a href="https://pages.nist.gov/800-63-4/sp800-63b.html" target="_blank" rel="noreferrer">NIST SP 800-63B</a>, 'Rules for passwords themselves: length, breached-password checks'],
        [<a href="https://haveibeenpwned.com/Passwords" target="_blank" rel="noreferrer">Pwned Passwords</a>, 'Check new passwords against known breaches'],
      ]}
    />
  );
}

const passwords: Topic = {
  id: 'passwords',
  title: 'Password Storage',
  badge: { text: 'PW', color: '#bf5af2' },
  group: 'Security',
  summary: 'Hashing, salting and slow hashes: storing passwords so a breach doesn’t leak them.',
  updated: 'December 2026',
  sections: [
    { id: 'grinder', title: 'The Meat Grinder', summary: 'Why passwords are hashed, not encrypted.', keywords: 'hash hashing encryption reverse one-way password storage', Content: Grinder },
    { id: 'salt', title: 'Salt', summary: 'Same password, different hashes.', keywords: 'salt rainbow table precomputed same password hash demo', Content: Salt },
    { id: 'slow', title: 'Slow on Purpose', summary: 'How long a password survives each algorithm.', keywords: 'crack time brute force gpu md5 sha256 bcrypt argon2 slow hash work factor', Content: Slow },
    { id: 'what-to-use', title: 'What to Use', summary: 'Algorithms and settings, in order of preference.', keywords: 'argon2id scrypt bcrypt pbkdf2 owasp settings cost iterations', Content: WhatToUse },
    { id: 'recipes', title: 'Code Recipes', summary: 'Node and Python, plus how a hash string reads.', keywords: 'code example node argon2 python argon2-cffi verify rehash', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways passwords leak.', keywords: 'mistakes encryption md5 salt logging upgrade', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'OWASP, NIST and breach checks.', keywords: 'links owasp nist pwned passwords', Content: Reading },
  ],
};

export default passwords;
