import type { Section, Topic } from '../topics/types';

export interface SearchEntry {
  topic: Topic;
  /** null when the entry is the topic itself. */
  section: Section | null;
  title: string;
  /** Lower-cased text the query is matched against. */
  haystack: string;
}

/** Every topic and every section becomes one searchable entry. */
export function buildSearchIndex(topics: readonly Topic[]): SearchEntry[] {
  return topics.flatMap((topic) => [
    {
      topic,
      section: null,
      title: topic.title,
      haystack: `${topic.title} ${topic.summary}`.toLowerCase(),
    },
    ...topic.sections.map((section) => ({
      topic,
      section,
      title: section.title,
      haystack: `${section.title} ${section.summary} ${section.keywords}`.toLowerCase(),
    })),
  ]);
}

/** Entries containing every word of the query, in index order. */
export function search(index: readonly SearchEntry[], query: string): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return index.filter((entry) => words.every((word) => entry.haystack.includes(word)));
}
