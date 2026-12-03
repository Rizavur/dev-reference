import { describe, expect, it } from 'vitest';
import type { Topic } from '../topics/types';
import { buildSearchIndex, search } from './search';

const Empty = () => null;

const topics: Topic[] = [
  {
    id: 'jwt',
    title: 'JWT',
    badge: { text: 'JWT', color: '#000' },
    group: 'Security',
    summary: 'Signed tokens',
    updated: 'Now',
    sections: [
      { id: 'claims', title: 'Claims', summary: 'Registered names', keywords: 'exp iss aud', Content: Empty },
      { id: 'keys', title: 'Keys', summary: 'JWKS', keywords: 'rotation kid', Content: Empty },
    ],
  },
];

describe('search', () => {
  const index = buildSearchIndex(topics);

  it('indexes the topic and each section', () => {
    expect(index.map((e) => e.title)).toEqual(['JWT', 'Claims', 'Keys']);
  });

  it('matches keywords, ignoring case', () => {
    expect(search(index, 'KID').map((e) => e.section?.id)).toEqual(['keys']);
  });

  it('requires every word to match', () => {
    expect(search(index, 'exp rotation')).toEqual([]);
  });

  it('returns nothing for a blank query', () => {
    expect(search(index, '   ')).toEqual([]);
  });
});
