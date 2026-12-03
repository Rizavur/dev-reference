import type { ReactNode } from 'react';

interface GlossaryProps {
  /** [term, meaning] pairs */
  items: readonly (readonly [string, ReactNode])[];
}

export function Glossary({ items }: GlossaryProps) {
  return (
    <dl className="glossary">
      {items.map(([term, meaning]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
