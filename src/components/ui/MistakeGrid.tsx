/** Classic mistakes, each as a one-line everyday comparison plus its fix. */

export interface Mistake {
  name: string;
  severity: 'Critical' | 'High' | 'Medium';
  /** "Like …": an everyday comparison. */
  like: string;
  fix: string;
}

const SEVERITY_COLOUR = { Critical: 'c-red', High: 'c-orange', Medium: 'c-yellow' } as const;

export function MistakeGrid({ items }: { items: readonly Mistake[] }) {
  return (
    <ul className="attack-grid">
      {items.map((item) => (
        <li key={item.name} className="attack">
          <div className="attack-head">
            <b>{item.name}</b>
            <span className={`tag ${SEVERITY_COLOUR[item.severity]}`}>{item.severity}</span>
          </div>
          <p className="attack-like">{item.like}</p>
          <p className="attack-fix">
            <span aria-hidden="true">→ </span>
            <span className="sr-only">Fix: </span>
            {item.fix}
          </p>
        </li>
      ))}
    </ul>
  );
}
