/** Bottom tab bar for phones. Tabs navigate; they never perform actions. */
import { BookIcon, SearchIcon } from './icons';
import { navigate, SEARCH_ROUTE } from './routing';

export function TabBar({ route }: { route: string }) {
  const onSearch = route === SEARCH_ROUTE;
  return (
    <nav className="tabbar" aria-label="Main">
      <button type="button" className="tab" aria-current={!onSearch ? 'page' : undefined} onClick={() => navigate('')}>
        <BookIcon />
        Library
      </button>
      <button
        type="button"
        className="tab"
        aria-current={onSearch ? 'page' : undefined}
        onClick={() => navigate(SEARCH_ROUTE)}
      >
        <SearchIcon />
        Search
      </button>
    </nav>
  );
}
