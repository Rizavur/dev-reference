/**
 * Rough offline cracking estimates for a RANDOM password, for the comparison chart.
 * Speeds are order-of-magnitude figures for one high-end consumer GPU; real numbers vary by hardware.
 */

export type Algorithm = 'md5' | 'sha256' | 'bcrypt' | 'argon2id';

export const ALGORITHMS: Record<Algorithm, { label: string; guessesPerSecond: number; note: string }> = {
  md5: { label: 'MD5', guessesPerSecond: 1.6e11, note: 'Fast hash: built for speed, so are attackers' },
  sha256: { label: 'SHA-256', guessesPerSecond: 2e10, note: 'Still a fast hash, even with a salt' },
  bcrypt: { label: 'bcrypt (cost 12)', guessesPerSecond: 1.5e3, note: 'Deliberately slow' },
  argon2id: { label: 'Argon2id', guessesPerSecond: 1e3, note: 'Slow and memory-hard: GPUs gain little' },
};

export const CHARSETS = {
  digits: { label: 'Digits', size: 10 },
  lower: { label: 'a–z', size: 26 },
  alnum: { label: 'a–z A–Z 0–9', size: 62 },
  all: { label: 'All Symbols', size: 95 },
} as const;

export type Charset = keyof typeof CHARSETS;

/** Average seconds to find a random password: half the keyspace. */
export function averageSeconds(length: number, charset: Charset, algorithm: Algorithm): number {
  const keyspace = CHARSETS[charset].size ** length;
  return keyspace / 2 / ALGORITHMS[algorithm].guessesPerSecond;
}

const UNITS: readonly [string, number][] = [
  ['year', 365.25 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** "3 hours", "about 2 million years", "instantly". */
export function humanDuration(seconds: number): string {
  if (seconds < 1) return 'instantly';
  const years = seconds / UNITS[0]![1];
  if (years >= 1.4e10) return 'longer than the age of the universe';
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      const value = seconds / size;
      if (value >= 1e6) return `about ${Math.round(value / 1e6).toLocaleString('en')} million ${unit}s`;
      if (value >= 1e3) return `about ${Math.round(value / 1e3).toLocaleString('en')} thousand ${unit}s`;
      const rounded = Math.round(value);
      return `${rounded} ${unit}${rounded === 1 ? '' : 's'}`;
    }
  }
  return 'instantly';
}
