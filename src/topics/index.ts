/**
 * The topics in the reference.
 *
 * To add one:
 *   1. Copy _template.tsx to a new file, such as oauth.tsx, and fill it in.
 *   2. Import it below and add it to TOPICS.
 * The sidebar, library, search and section links all pick it up automatically.
 */
import jwt from './jwt';
import type { Topic } from './types';

export const TOPICS: readonly Topic[] = [jwt];

/** Shown as placeholders in the library. Remove a name once its topic exists. */
export const PLANNED: readonly string[] = ['OAuth 2.0 & OpenID Connect', 'CORS', 'HTTP Caching', 'Git Recovery'];
