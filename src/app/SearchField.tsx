import { useId, type Ref } from 'react';
import { SearchIcon } from './icons';

interface SearchFieldProps {
  query: string;
  onQueryChange: (query: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
}

export function SearchField({ query, onQueryChange, inputRef, autoFocus = false }: SearchFieldProps) {
  const id = useId();
  return (
    <div className="search" role="search">
      <SearchIcon />
      <label htmlFor={id} className="sr-only">
        Search the reference
      </label>
      <input
        id={id}
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        placeholder="Search"
        value={query}
        // Focusing on arrival is expected on a dedicated search screen.
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onQueryChange(e.target.value)}
      />
    </div>
  );
}
