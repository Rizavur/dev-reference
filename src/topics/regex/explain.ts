/**
 * Turns a regular expression into plain-English pieces, for the playground.
 * Covers the common syntax (JavaScript flavour); rare features fall back to "the character …".
 */

export interface Piece {
  token: string;
  meaning: string;
}

const ESCAPES: Record<string, string> = {
  d: 'a digit (0–9)',
  D: 'anything except a digit',
  w: 'a word character (letter, digit or _)',
  W: 'anything except a word character',
  s: 'a space, tab or line break',
  S: 'anything except whitespace',
  b: 'a word boundary',
  B: 'not a word boundary',
  n: 'a line break',
  t: 'a tab',
};

const GROUP_OPENERS: readonly [string, string][] = [
  ['(?:', 'start of a group (not captured)'],
  ['(?=', 'followed by… (lookahead)'],
  ['(?!', 'not followed by… (negative lookahead)'],
  ['(?<=', 'preceded by… (lookbehind)'],
  ['(?<!', 'not preceded by… (negative lookbehind)'],
];

const isQuantifierStart = (pattern: string, i: number): boolean => {
  const ch = pattern[i];
  return ch === '*' || ch === '+' || ch === '?' || (ch === '{' && /^\{\d+(,\d*)?\}/.test(pattern.slice(i)));
};

export function explain(pattern: string): Piece[] {
  const pieces: Piece[] = [];
  let literal = '';
  let groupNumber = 0;

  const flushLiteral = () => {
    if (literal) pieces.push({ token: literal, meaning: `the text “${literal}”` });
    literal = '';
  };

  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i] ?? '';

    // Quantifiers apply to the previous single item, so split it off a run of literal text.
    if (isQuantifierStart(pattern, i)) {
      if (literal.length > 1) {
        const last = literal.slice(-1);
        literal = literal.slice(0, -1);
        flushLiteral();
        literal = last;
      }
      flushLiteral();
      let token = ch;
      let meaning: string;
      if (ch === '{') {
        token = /^\{\d+(,\d*)?\}/.exec(pattern.slice(i))?.[0] ?? ch;
        const [min, max] = token.slice(1, -1).split(',');
        meaning =
          max === undefined ? `exactly ${min} times` : max === '' ? `${min} or more times` : `between ${min} and ${max} times`;
      } else {
        meaning = { '*': 'zero or more times', '+': 'one or more times', '?': 'optional (zero or one time)' }[ch] ?? '';
      }
      i += token.length;
      if (pattern[i] === '?' && ch !== '?') {
        token += '?';
        meaning += ', as few as possible (lazy)';
        i += 1;
      } else if (ch === '?' && pattern[i] === '?') {
        token += '?';
        meaning += ', preferring none (lazy)';
        i += 1;
      }
      pieces.push({ token, meaning: `…${meaning}` });
      continue;
    }

    if (ch === '\\') {
      flushLiteral();
      const next = pattern[i + 1] ?? '';
      pieces.push({ token: `\\${next}`, meaning: ESCAPES[next] ?? `the character “${next}”` });
      i += 2;
      continue;
    }

    if (ch === '[') {
      flushLiteral();
      let j = i + 1;
      if (pattern[j] === '^') j += 1;
      if (pattern[j] === ']') j += 1;
      while (j < pattern.length && pattern[j] !== ']') j += pattern[j] === '\\' ? 2 : 1;
      const token = pattern.slice(i, j + 1);
      const negated = token.startsWith('[^');
      const inner = token.slice(negated ? 2 : 1, -1);
      pieces.push({ token, meaning: negated ? `any character except ${inner}` : `one of ${inner}` });
      i = j + 1;
      continue;
    }

    if (ch === '(') {
      flushLiteral();
      const named = /^\(\?<([A-Za-z_]\w*)>/.exec(pattern.slice(i));
      const opener = GROUP_OPENERS.find(([prefix]) => pattern.startsWith(prefix, i));
      if (named) {
        groupNumber += 1;
        pieces.push({ token: named[0], meaning: `start of group “${named[1]}” (captured)` });
        i += named[0].length;
      } else if (opener) {
        pieces.push({ token: opener[0], meaning: opener[1] });
        i += opener[0].length;
      } else {
        groupNumber += 1;
        pieces.push({ token: '(', meaning: `start of group ${groupNumber} (captured)` });
        i += 1;
      }
      continue;
    }

    const single: Record<string, string> = {
      ')': 'end of group',
      '|': 'or',
      '.': 'any character except a line break',
      '^': 'start of the text (or line, with the m flag)',
      $: 'end of the text (or line, with the m flag)',
    };
    if (single[ch]) {
      flushLiteral();
      pieces.push({ token: ch, meaning: single[ch] });
      i += 1;
      continue;
    }

    literal += ch;
    i += 1;
  }
  flushLiteral();
  return pieces;
}

export interface Match {
  start: number;
  end: number;
  text: string;
  groups: Record<string, string | undefined>;
}

const MAX_MATCHES = 500;

/** All matches of `pattern` in `text`, or an error message if the pattern is invalid. */
export function findMatches(pattern: string, flags: string, text: string): { matches: Match[]; error: string | null } {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags.includes('g') ? flags : `${flags}g`);
  } catch (e) {
    return { matches: [], error: e instanceof Error ? e.message : 'Invalid pattern' };
  }
  const matches: Match[] = [];
  let found: RegExpExecArray | null;
  while (matches.length < MAX_MATCHES && (found = regex.exec(text)) !== null) {
    if (found[0] === '') {
      regex.lastIndex += 1; // avoid looping forever on empty matches
      continue;
    }
    matches.push({ start: found.index, end: found.index + found[0].length, text: found[0], groups: { ...found.groups } });
  }
  return { matches, error: null };
}
