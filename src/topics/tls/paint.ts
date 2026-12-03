/**
 * The paint-mixing picture of Diffie-Hellman key exchange.
 * A paint is a list of ingredients; its colour is their average. Mixing joins the lists,
 * so the order of mixing doesn't matter, just as in the real maths.
 */

export type Paint = readonly string[];

const toRgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb: readonly number[]): string =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

export const mix = (...paints: Paint[]): Paint => paints.flat();

/** The colour you'd see: the average of every ingredient. */
export function colourOf(paint: Paint): string {
  if (paint.length === 0) return '#ffffff';
  const sum = paint.map(toRgb).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]);
  return toHex(sum.map((c) => c / paint.length));
}

/** Same ingredients in any order: the same paint. */
export const samePaint = (a: Paint, b: Paint): boolean =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();
