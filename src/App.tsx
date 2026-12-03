/**
 * App shell. Follows Apple's navigation pattern: a tab bar on phones
 * that becomes a sidebar on wide screens (see styles.css, section 3).
 */
import { useEffect, useRef, useState } from 'react';
import { navigate, scrollToSection, SEARCH_ROUTE, useRoute } from './app/routing';
import { Sidebar } from './app/Sidebar';
import { TabBar } from './app/TabBar';
import { LibraryPage } from './pages/LibraryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SearchPage } from './pages/SearchPage';
import { TopicPage } from './pages/TopicPage';
import { TOPICS } from './topics';

const SITE_NAME = 'Dev Reference';
const WIDE_SCREEN = '(min-width: 900px)';

export function App() {
  const route = useRoute();
  const [query, setQuery] = useState('');
  // Remember which topic the highlighted section belongs to, so it resets on navigation without an effect.
  const [inView, setInView] = useState<{ topicId: string; sectionId: string } | null>(null);
  const activeSectionId = inView?.topicId === route ? inView.sectionId : null;
  const searchRef = useRef<HTMLInputElement>(null);
  /** A section to scroll to once the next topic page has rendered. */
  const pendingSectionId = useRef<string | null>(null);

  const topic = TOPICS.find((t) => t.id === route);

  // Title and scroll position follow the route.
  useEffect(() => {
    document.title = topic ? `${topic.title} · ${SITE_NAME}` : route === SEARCH_ROUTE ? `Search · ${SITE_NAME}` : SITE_NAME;
    const sectionId = pendingSectionId.current;
    pendingSectionId.current = null;
    if (topic && sectionId) scrollToSection(topic.id, sectionId);
    else if (route !== SEARCH_ROUTE) window.scrollTo(0, 0);
  }, [route, topic]);

  // "/" jumps to search, as on most documentation sites.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]');
      if (event.key !== '/' || typing) return;
      event.preventDefault();
      if (window.matchMedia(WIDE_SCREEN).matches && searchRef.current) searchRef.current.focus();
      else navigate(SEARCH_ROUTE);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function openResult(topicId: string, sectionId?: string) {
    pendingSectionId.current = sectionId ?? null;
    navigate(topicId);
  }

  let page;
  if (route === '') page = <LibraryPage />;
  else if (route === SEARCH_ROUTE) page = <SearchPage query={query} onQueryChange={setQuery} onOpen={openResult} />;
  else if (topic) page = <TopicPage key={topic.id} topic={topic} onSectionInView={setInView} />;
  else page = <NotFoundPage />;

  return (
    <div className="app">
      {/* A button, not a #main link: the hash is used for routing. */}
      <button type="button" className="skip-link" onClick={() => document.getElementById('main')?.focus()}>
        Skip to Content
      </button>
      <Sidebar
        route={route}
        activeSectionId={activeSectionId}
        query={query}
        onQueryChange={setQuery}
        searchRef={searchRef}
      />
      <main className="main" id="main" tabIndex={-1}>
        {page}
      </main>
      <TabBar route={route} />
    </div>
  );
}
