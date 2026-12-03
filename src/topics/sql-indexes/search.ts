/** Pure helpers for the SQL index demos. */

/** Rows a full table scan reads to find `index`: every row up to and including it. */
export const scanProbes = (index: number): number[] => Array.from({ length: index + 1 }, (_, i) => i);

/** Positions a sorted index looks at, halving the range each time (how a B-tree narrows down). */
export function indexProbes(sorted: readonly string[], target: string): number[] {
  const probes: number[] = [];
  let low = 0;
  let high = sorted.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    probes.push(mid);
    const value = sorted[mid] ?? '';
    if (value === target) break;
    if (value < target) low = mid + 1;
    else high = mid - 1;
  }
  return probes;
}

/**
 * How many leading columns of a composite index a WHERE clause can use.
 * Like a phone book sorted by last name, then first name: you can only jump using
 * columns from the left, without gaps.
 */
export function usablePrefix(indexColumns: readonly string[], whereColumns: readonly string[]): string[] {
  const used: string[] = [];
  for (const column of indexColumns) {
    if (!whereColumns.includes(column)) break;
    used.push(column);
  }
  return used;
}
