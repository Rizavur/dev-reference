/**
 * Two people with the same password. Without salt their hashes match (crack one, crack both,
 * and precomputed tables work). With a per-user salt, the hashes are unrelated.
 * SHA-256 is used here only because the browser has it built in; store passwords with Argon2id.
 */
import { useEffect, useState } from 'react';

const COMMON = new Set(['123456', 'password', 'hunter2', 'qwerty', 'letmein', 'iloveyou']);

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const randomSalt = (): string =>
  [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');

interface User {
  name: string;
  password: string;
  salt: string;
}

export function SaltDemo() {
  const [users, setUsers] = useState<User[]>(() => [
    { name: 'Alice', password: 'hunter2', salt: randomSalt() },
    { name: 'Bob', password: 'hunter2', salt: randomSalt() },
  ]);
  const [salted, setSalted] = useState(false);
  const [hashes, setHashes] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(users.map((u) => sha256Hex(salted ? u.salt + u.password : u.password))).then((result) => {
      if (!cancelled) setHashes(result);
    });
    return () => {
      cancelled = true;
    };
  }, [users, salted]);

  const same = hashes.length === 2 && hashes[0] === hashes[1];

  return (
    <div className="card salt-demo">
      <label className="toggle">
        <input type="checkbox" role="switch" checked={salted} onChange={(e) => setSalted(e.target.checked)} />
        <span>Add a unique salt per user</span>
      </label>

      <div className="compare">
        {users.map((user, i) => (
          <div className="token-tile" key={user.name}>
            <span className="tile-kicker">{user.name}</span>
            <label htmlFor={`pw-${user.name}`} className="sr-only">
              {user.name}’s password
            </label>
            <input
              id={`pw-${user.name}`}
              value={user.password}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setUsers((all) => all.map((u, j) => (j === i ? { ...u, password: e.target.value } : u)))}
            />
            {salted && (
              <small>
                salt: <code>{user.salt}</code>
              </small>
            )}
            <code className={`hash ${same ? 'match' : ''}`} key={hashes[i]}>
              {(hashes[i] ?? '').slice(0, 24)}…
            </code>
            {!salted && COMMON.has(user.password) && (
              <small className="warn-inline">Found instantly in a precomputed table of common passwords</small>
            )}
          </div>
        ))}
      </div>

      <p className={`outcome ${same ? 'c-red' : 'c-green'}`} aria-live="polite">
        {same
          ? 'Identical hashes: crack one and you’ve cracked both, and attackers can precompute them.'
          : salted
            ? 'Same password, unrelated hashes: each must be attacked separately.'
            : 'Different passwords, different hashes.'}
      </p>
    </div>
  );
}
