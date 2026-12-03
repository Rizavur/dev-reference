import type { Topic } from '../topics/types';

/** Relative luminance of a #rrggbb colour (0 = black, 1 = white), per WCAG. */
function luminance(hex: string): number {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

/** The small coloured square that stands for a topic. Text turns dark on light colours, for contrast. */
interface TopicBadgeProps {
  badge: Topic['badge'];
  /** sm: sidebar, md: lists, lg: topic header */
  size?: 'sm' | 'md' | 'lg';
}

export function TopicBadge({ badge, size = 'sm' }: TopicBadgeProps) {
  const dark = luminance(badge.color) > 0.4;
  return (
    <span
      className={`badge badge-${size}${badge.text.length > 2 ? ' badge-long' : ''}`}
      style={{ background: badge.color, color: dark ? '#1d1d1f' : '#ffffff' }}
      aria-hidden="true"
    >
      {badge.text}
    </span>
  );
}
