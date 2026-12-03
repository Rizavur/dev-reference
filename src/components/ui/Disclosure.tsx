import type { ReactNode } from 'react';

interface DisclosureProps {
  title: string;
  /** Small label on the right, such as a severity. */
  tag?: string;
  children: ReactNode;
}

/** Expandable row, built on the native <details> element. */
export function Disclosure({ title, tag, children }: DisclosureProps) {
  return (
    <details className="expand">
      <summary>
        <span>{title}</span>
        {tag && <span className="tag">{tag}</span>}
      </summary>
      <div className="expand-body">{children}</div>
    </details>
  );
}
