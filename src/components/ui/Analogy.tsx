import type { ReactNode } from 'react';

interface AnalogyProps {
  children: ReactNode;
}

/** A one-line everyday comparison that opens a section. */
export function Analogy({ children }: AnalogyProps) {
  return (
    <p className="analogy">
      <span className="analogy-label">Think of It Like</span>
      <span>{children}</span>
    </p>
  );
}
