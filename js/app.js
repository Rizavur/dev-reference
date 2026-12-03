// App shell: navigation, search and routing.
//
// Routes live in the URL hash so pages can be bookmarked:
//   (empty)   → Library (home)
//   #search   → Search
//   #jwt      → a topic, by its id
//
// Layout follows Apple's pattern: a tab bar on phones that becomes
// a sidebar on wide screens.

import { html, useState, useEffect, useMemo, useRef, createRoot } from './lib/react.js';
import { TOPICS, PLANNED } from './topics/index.js';

// ───────────── Routing ─────────────

const readRoute = () => decodeURIComponent(window.location.hash.slice(1));

function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

const navigate = (route) => {
  window.location.hash = route;
};

/** Scroll to a section after the topic page has rendered. */
function scrollToSection(topicId, sectionId) {
  requestAnimationFrame(() => {
    const el = document.getElementById(`${topicId}-${sectionId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// ───────────── Search ─────────────

/** Every topic and section becomes one searchable entry. */
const SEARCH_INDEX = TOPICS.flatMap((topic) => [
  { topic, section: null, title: topic.title, text: `${topic.title} ${topic.summary}` },
  ...topic.sections.map((section) => ({
    topic,
    section,
    title: section.title,
    text: `${section.title} ${section.summary} ${section.keywords}`,
  })),
]);

function search(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return SEARCH_INDEX.filter((entry) => {
    const text = entry.text.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

// ───────────── Icons (inline SVG, labelled by their buttons) ─────────────

const BookIcon = () => html`
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5" /><path d="M9 7h6" />
  </svg>`;

const SearchIcon = () => html`
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
  </svg>`;

// ───────────── Pieces of the shell ─────────────

function Badge({ badge }) {
  return html`<span className="dot-icon" style=${{ background: badge.color }} aria-hidden="true">${badge.text}</span>`;
}

function SearchField({ query, onQuery, inputRef, autoFocus = false }) {
  return html`
    <div className="search" role="search">
      <${SearchIcon} />
      <label htmlFor=${autoFocus ? 'search-main' : 'search-side'} className="sr-only">Search the reference</label>
      <input id=${autoFocus ? 'search-main' : 'search-side'} ref=${inputRef} type="search"
             placeholder="Search" value=${query} autoFocus=${autoFocus}
             autoComplete="off" spellCheck="false"
             onChange=${(e) => onQuery(e.target.value)} />
    </div>
  `;
}

function Sidebar({ route, activeSection, query, onQuery, searchRef }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const t of TOPICS) map.set(t.group, [...(map.get(t.group) || []), t]);
    return [...map.entries()];
  }, []);

  return html`
    <nav className="sidebar" aria-label="Topics">
      <div className="sidebar-title">Dev Reference</div>
      <${SearchField} query=${query} inputRef=${searchRef}
                      onQuery=${(q) => { onQuery(q); if (q) navigate('search'); }} />

      <button className="nav-item" aria-current=${route === '' ? 'page' : undefined}
              onClick=${() => navigate('')}>
        <${BookIcon} /> Library
      </button>

      ${groups.map(([group, topics]) => html`
        <div key=${group}>
          <div className="nav-group">${group}</div>
          ${topics.map((t) => html`
            <div key=${t.id}>
              <button className="nav-item" aria-current=${route === t.id ? 'page' : undefined}
                      onClick=${() => navigate(t.id)}>
                <${Badge} badge=${t.badge} /> ${t.title}
              </button>
              ${route === t.id && html`
                <div className="nav-sub">
                  ${t.sections.map((s) => html`
                    <button key=${s.id} className="nav-item"
                            aria-current=${activeSection === s.id ? 'location' : undefined}
                            style=${activeSection === s.id ? { color: 'var(--blue)', fontWeight: 600 } : null}
                            onClick=${() => scrollToSection(t.id, s.id)}>${s.title}</button>
                  `)}
                </div>
              `}
            </div>
          `)}
        </div>
      `)}
    </nav>
  `;
}

function TabBar({ route }) {
  const onLibrary = route !== 'search';
  return html`
    <nav className="tabbar" aria-label="Main">
      <button className="tab" aria-current=${onLibrary ? 'page' : undefined} onClick=${() => navigate('')}>
        <${BookIcon} /> Library
      </button>
      <button className="tab" aria-current=${!onLibrary ? 'page' : undefined} onClick=${() => navigate('search')}>
        <${SearchIcon} /> Search
      </button>
    </nav>
  `;
}

// ───────────── Pages ─────────────

function LibraryPage() {
  return html`
    <div className="page">
      <div className="topic-head">
        <h1>Library</h1>
        <p className="lede">Your quick-reference notes on the parts of software that are easy to forget.</p>
      </div>
      <div className="library">
        ${TOPICS.map((t) => html`
          <button key=${t.id} className="topic-card" onClick=${() => navigate(t.id)}>
            <${Badge} badge=${t.badge} />
            <h3>${t.title}</h3>
            <span style=${{ color: 'var(--label-2)' }}>${t.summary}</span>
            <span className="meta">${t.sections.length} sections · ${t.group}</span>
          </button>
        `)}
        ${PLANNED.map((name) => html`
          <div key=${name} className="topic-card soon" aria-label=${`${name}, not written yet`}>
            <h3>${name}</h3>
            <span className="meta">Not written yet</span>
          </div>
        `)}
      </div>
    </div>
  `;
}

function SearchPage({ query, onQuery, onOpen }) {
  const results = search(query);
  return html`
    <div className="page">
      <div className="topic-head"><h1>Search</h1></div>
      <${SearchField} query=${query} onQuery=${onQuery} autoFocus=${true} />
      ${query.trim() === ''
        ? html`<p className="empty">Search topics and sections, such as “refresh token”, “kid” or “alg none”.</p>`
        : results.length === 0
          ? html`<p className="empty">No matches for “${query}”. Try a shorter word.</p>`
          : html`
            <ul className="results" aria-live="polite">
              ${results.map((r) => html`
                <li key=${r.topic.id + (r.section?.id || '')}>
                  <button className="result" onClick=${() => onOpen(r.topic.id, r.section?.id)}>
                    ${r.title}
                    <small>${r.section ? `${r.topic.title} · ${r.section.summary}` : r.topic.summary}</small>
                  </button>
                </li>
              `)}
            </ul>
          `}
    </div>
  `;
}

function TopicPage({ topic, onSectionInView }) {
  // Track which section is on screen, to highlight it in the sidebar.
  useEffect(() => {
    const sections = topic.sections
      .map((s) => document.getElementById(`${topic.id}-${s.id}`))
      .filter(Boolean);
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) onSectionInView(visible[0].target.dataset.section);
      },
      { rootMargin: '-10% 0px -70% 0px' },
    );
    sections.forEach((el) => sectionObserver.observe(el));
    return () => sectionObserver.disconnect();
  }, [topic, onSectionInView]);

  return html`
    <article className="page">
      <button className="back" onClick=${() => navigate('')}>‹ Library</button>
      <header className="topic-head">
        <div className="eyebrow">${topic.group} · Updated ${topic.updated}</div>
        <h1>${topic.title}</h1>
        <p className="lede">${topic.summary}</p>
      </header>

      <nav className="jump" aria-label="Sections">
        ${topic.sections.map((s) => html`
          <button key=${s.id} onClick=${() => scrollToSection(topic.id, s.id)}>${s.title}</button>
        `)}
      </nav>

      ${topic.sections.map((s) => html`
        <section key=${s.id} id=${`${topic.id}-${s.id}`} data-section=${s.id}
                 className="section" aria-labelledby=${`${topic.id}-${s.id}-title`}>
          <h2 id=${`${topic.id}-${s.id}-title`}>${s.title}</h2>
          <p className="summary">${s.summary}</p>
          ${s.render()}
        </section>
      `)}
    </article>
  `;
}

function NotFound() {
  return html`
    <div className="page">
      <h1>Page Not Found</h1>
      <p className="lede">That topic doesn’t exist yet.</p>
      <button className="prominent" onClick=${() => navigate('')}>Go to Library</button>
    </div>
  `;
}

// ───────────── App ─────────────

function App() {
  const route = useRoute();
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState(null);
  const searchRef = useRef(null);

  const topic = TOPICS.find((t) => t.id === route);

  // Page title and scroll position follow the route.
  useEffect(() => {
    document.title = topic ? `${topic.title} · Dev Reference` : route === 'search' ? 'Search · Dev Reference' : 'Dev Reference';
    if (route !== 'search') window.scrollTo(0, 0);
    setActiveSection(null);
  }, [route]);

  // Press "/" to jump to search, like many docs sites.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || /input|textarea/i.test(document.activeElement?.tagName)) return;
      e.preventDefault();
      if (window.matchMedia('(min-width: 900px)').matches && searchRef.current) searchRef.current.focus();
      else navigate('search');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function openResult(topicId, sectionId) {
    navigate(topicId);
    if (sectionId) setTimeout(() => scrollToSection(topicId, sectionId), 60);
  }

  let page;
  if (route === '') page = html`<${LibraryPage} />`;
  else if (route === 'search') page = html`<${SearchPage} query=${query} onQuery=${setQuery} onOpen=${openResult} />`;
  else if (topic) page = html`<${TopicPage} key=${topic.id} topic=${topic} onSectionInView=${setActiveSection} />`;
  else page = html`<${NotFound} />`;

  return html`
    <div className="app">
      <${Sidebar} route=${route} activeSection=${activeSection}
                  query=${query} onQuery=${setQuery} searchRef=${searchRef} />
      <main className="main" id="main">${page}</main>
      <${TabBar} route=${route} />
    </div>
  `;
}

createRoot(document.getElementById('root')).render(html`<${App} />`);
