/**
 * The topics in the reference, in sidebar order within each group.
 *
 * To add one:
 *   1. Copy the _template folder, for example to src/topics/regex/, and fill in index.tsx.
 *      Put the topic's own interactive widgets in the same folder.
 *   2. Import it below and add it to TOPICS.
 * The sidebar, library, search and section links all pick it up automatically.
 */
import caching from './caching';
import cors from './cors';
import git from './git';
import httpStatus from './http-status';
import jwt from './jwt';
import oauth from './oauth';
import passwords from './passwords';
import regex from './regex';
import saml from './saml';
import sqlIndexes from './sql-indexes';
import tls from './tls';
import type { Topic } from './types';

export const TOPICS: readonly Topic[] = [
  // Security
  jwt,
  oauth,
  saml,
  passwords,
  tls,
  // Web
  cors,
  caching,
  httpStatus,
  // Data
  sqlIndexes,
  // Tools
  git,
  regex,
];

/** Shown as placeholders in the library. Remove a name once its topic exists. */
export const PLANNED: readonly string[] = [];
