import { buildSearchIndex, search } from '../app/search';
import { SearchField } from '../app/SearchField';
import { TOPICS } from '../topics';

const SEARCH_INDEX = buildSearchIndex(TOPICS);

interface SearchPageProps {
  query: string;
  onQueryChange: (query: string) => void;
  onOpen: (topicId: string, sectionId?: string) => void;
}

export function SearchPage({ query, onQueryChange, onOpen }: SearchPageProps) {
  const results = search(SEARCH_INDEX, query);
  const blank = query.trim() === '';

  return (
    <div className="page">
      <header className="topic-head">
        <h1>Search</h1>
      </header>
      <SearchField query={query} onQueryChange={onQueryChange} autoFocus />

      <div aria-live="polite">
        {blank && <p className="empty">Search topics and sections, such as “refresh token”, “kid” or “alg none”.</p>}
        {!blank && results.length === 0 && <p className="empty">No matches for “{query}”. Try a shorter word.</p>}
        {results.length > 0 && <p className="sr-only">{results.length} results</p>}
      </div>

      {results.length > 0 && (
        <ul className="results">
          {results.map((entry) => (
            <li key={`${entry.topic.id}/${entry.section?.id ?? ''}`}>
              <button type="button" className="result" onClick={() => onOpen(entry.topic.id, entry.section?.id)}>
                {entry.title}
                <small>{entry.section ? `${entry.topic.title} · ${entry.section.summary}` : entry.topic.summary}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
