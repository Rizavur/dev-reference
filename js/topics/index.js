// The list of topics in the reference.
//
// To add a topic:
//   1. Copy _template.js to a new file, e.g. oauth.js, and fill it in.
//   2. Import it below and add it to TOPICS.
// The sidebar, library, search and section links all pick it up automatically.

import jwt from './jwt.js';

export const TOPICS = [jwt];

// Shown as dashed placeholders on the home screen so the library
// doesn't look empty. Delete a line once its topic exists.
export const PLANNED = [
  'OAuth 2.0 & OpenID Connect',
  'CORS',
  'HTTP Caching',
  'Git Recovery',
];
