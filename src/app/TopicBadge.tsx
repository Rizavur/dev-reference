import type { Topic } from '../topics/types';

/** The small coloured square that stands for a topic. */
export function TopicBadge({ badge }: { badge: Topic['badge'] }) {
  return (
    <span className="badge" style={{ background: badge.color }} aria-hidden="true">
      {badge.text}
    </span>
  );
}
