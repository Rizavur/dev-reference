import { describe, expect, it } from 'vitest';
import { explain, findMatches } from './explain';

const tokens = (pattern: string) => explain(pattern).map((p) => p.token);

describe('explain', () => {
  it('splits a date pattern into pieces', () => {
    expect(tokens('\\d{4}-\\d{2}')).toEqual(['\\d', '{4}', '-', '\\d', '{2}']);
  });

  it('applies a quantifier to the last literal character only', () => {
    expect(tokens('colou?r')).toEqual(['colo', 'u', '?', 'r']);
  });

  it('recognises lazy quantifiers', () => {
    const pieces = explain('<.+?>');
    expect(pieces.map((p) => p.token)).toEqual(['<', '.', '+?', '>']);
    expect(pieces[2]?.meaning).toMatch(/lazy/);
  });

  it('describes classes, groups and anchors', () => {
    const pieces = explain('^(?<year>[0-9]+)|[^a-z]$');
    expect(pieces.map((p) => p.token)).toEqual(['^', '(?<year>', '[0-9]', '+', ')', '|', '[^a-z]', '$']);
    expect(pieces[1]?.meaning).toMatch(/year/);
    expect(pieces[6]?.meaning).toMatch(/except/);
  });
});

describe('findMatches', () => {
  it('finds every match with named groups', () => {
    const { matches } = findMatches('(?<y>\\d{4})', '', 'from 2024 to 2026');
    expect(matches.map((m) => m.groups.y)).toEqual(['2024', '2026']);
  });

  it('reports invalid patterns instead of throwing', () => {
    expect(findMatches('(', '', 'x').error).not.toBeNull();
  });

  it('does not loop forever on empty matches', () => {
    expect(findMatches('a*', '', 'baaa').matches.map((m) => m.text)).toEqual(['aaa']);
  });
});
