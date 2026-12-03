/** Sidebar for wide screens: search, the library, and the current topic's sections. */
import type { Ref } from 'react';
import { TOPIC_GROUPS } from '../topics';
import { BookIcon } from './icons';
import { navigate, scrollToSection, SEARCH_ROUTE } from './routing';
import { SearchField } from './SearchField';
import { TopicBadge } from './TopicBadge';

interface SidebarProps {
  route: string;
  activeSectionId: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  searchRef: Ref<HTMLInputElement>;
}

export function Sidebar({ route, activeSectionId, query, onQueryChange, searchRef }: SidebarProps) {
  function changeQuery(next: string) {
    onQueryChange(next);
    if (next && route !== SEARCH_ROUTE) navigate(SEARCH_ROUTE);
  }

  return (
    <nav className="sidebar" aria-label="Topics">
      <div className="sidebar-title">Dev Reference</div>
      <SearchField query={query} onQueryChange={changeQuery} inputRef={searchRef} />

      <button
        type="button"
        className="nav-item"
        aria-current={route === '' ? 'page' : undefined}
        onClick={() => navigate('')}
      >
        <BookIcon />
        Library
      </button>

      {TOPIC_GROUPS.map(([group, topics]) => (
        <div key={group}>
          <div className="nav-group">{group}</div>
          {topics.map((topic) => (
            <div key={topic.id}>
              <button
                type="button"
                className="nav-item"
                aria-current={route === topic.id ? 'page' : undefined}
                onClick={() => navigate(topic.id)}
              >
                <TopicBadge badge={topic.badge} />
                <span className="nav-label" title={topic.title}>
                  {topic.shortTitle ?? topic.title}
                </span>
              </button>
              {route === topic.id && (
                <div className="nav-sub">
                  {topic.sections.map((section) => (
                    <button
                      type="button"
                      key={section.id}
                      className="nav-item"
                      aria-current={activeSectionId === section.id ? 'location' : undefined}
                      onClick={() => scrollToSection(topic.id, section.id)}
                    >
                      {section.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </nav>
  );
}
