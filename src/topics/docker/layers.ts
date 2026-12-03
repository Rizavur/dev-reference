/**
 * Docker build cache model: each instruction is a layer. A layer is rebuilt if its own inputs
 * changed, or if any layer before it was rebuilt; everything after the first rebuilt layer rebuilds too.
 */

export type Change = 'code' | 'dependency' | 'base';

export interface Layer {
  instruction: string;
  /** Which kinds of change invalidate this layer's own inputs. */
  inputs: readonly Change[];
  /** Rough build time in seconds when not cached. */
  seconds: number;
}

/** Copying everything first: any code change also reinstalls dependencies. */
export const NAIVE: readonly Layer[] = [
  { instruction: 'FROM node:24-alpine', inputs: ['base'], seconds: 8 },
  { instruction: 'WORKDIR /app', inputs: [], seconds: 0 },
  { instruction: 'COPY . .', inputs: ['code', 'dependency'], seconds: 1 },
  { instruction: 'RUN npm ci', inputs: [], seconds: 45 },
  { instruction: 'RUN npm run build', inputs: [], seconds: 20 },
];

/** Copying the lockfile first: code changes reuse the installed dependencies. */
export const ORDERED: readonly Layer[] = [
  { instruction: 'FROM node:24-alpine', inputs: ['base'], seconds: 8 },
  { instruction: 'WORKDIR /app', inputs: [], seconds: 0 },
  { instruction: 'COPY package.json package-lock.json ./', inputs: ['dependency'], seconds: 1 },
  { instruction: 'RUN npm ci', inputs: [], seconds: 45 },
  { instruction: 'COPY . .', inputs: ['code', 'dependency'], seconds: 1 },
  { instruction: 'RUN npm run build', inputs: [], seconds: 20 },
];

/** For each layer, whether it is rebuilt after the given change. */
export function rebuilt(layers: readonly Layer[], change: Change): boolean[] {
  const first = layers.findIndex((layer) => layer.inputs.includes(change));
  return layers.map((_, i) => first !== -1 && i >= first);
}

export function buildSeconds(layers: readonly Layer[], change: Change): number {
  const flags = rebuilt(layers, change);
  return layers.reduce((sum, layer, i) => sum + (flags[i] ? layer.seconds : 0), 0);
}
