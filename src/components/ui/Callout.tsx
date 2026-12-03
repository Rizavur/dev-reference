import type { ReactNode } from 'react';

interface CalloutProps {
  tone?: 'tip' | 'warn' | 'danger';
  title?: string;
  children: ReactNode;
}

/** A highlighted note. */
export function Callout({ tone = 'tip', title, children }: CalloutProps) {
  return (
    <aside className={`callout callout-${tone}`}>
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </aside>
  );
}
