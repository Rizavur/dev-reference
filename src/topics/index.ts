/**
 * The topics in the reference, in sidebar order within each group.
 *
 * To add one:
 *   1. Copy the _template folder, for example to src/topics/regex/, and fill in index.tsx.
 *      Put the topic's own interactive widgets in the same folder.
 *   2. Import it below and add it to TOPICS.
 * The sidebar, library, search and section links all pick it up automatically.
 */
import authnAuthz from './authn-authz';
import aws from './aws';
import betterAuth from './better-auth';
import awsCompute from './aws-compute';
import caching from './caching';
import cloudwatch from './cloudwatch';
import cookies from './cookies';
import cors from './cors';
import docker from './docker';
import git from './git';
import httpStatus from './http-status';
import jwt from './jwt';
import loadBalancers from './load-balancers';
import nestjs from './nestjs';
import nuxt from './nuxt';
import oauth from './oauth';
import openapi from './openapi';
import passwords from './passwords';
import prisma from './prisma';
import regex from './regex';
import saml from './saml';
import sgts from './sgts';
import singpass from './singpass';
import sqlIndexes from './sql-indexes';
import tanstack from './tanstack';
import terraform from './terraform';
import terragrunt from './terragrunt';
import tls from './tls';
import type { Topic } from './types';

export const TOPICS: readonly Topic[] = [
  // Security
  authnAuthz,
  jwt,
  oauth,
  saml,
  betterAuth,
  cookies,
  passwords,
  tls,
  // Singapore GovTech
  singpass,
  sgts,
  // Web
  cors,
  caching,
  httpStatus,
  // Frontend
  nuxt,
  tanstack,
  // Backend
  nestjs,
  prisma,
  openapi,
  // Data
  sqlIndexes,
  // Infra & DevOps
  docker,
  aws,
  awsCompute,
  loadBalancers,
  cloudwatch,
  terraform,
  terragrunt,
  // Tools
  git,
  regex,
];

/** Shown as placeholders in the library. Remove a name once its topic exists. */
export const PLANNED: readonly string[] = [
  'CI/CD with GitHub Actions',
  'Kubernetes',
  'Redis and Queues',
  'Testing Strategy',
  'API Design Patterns',
];

/** Topics grouped by their `group`, keeping the order of TOPICS. */
export const TOPIC_GROUPS: readonly (readonly [string, readonly Topic[]])[] = (() => {
  const groups = new Map<string, Topic[]>();
  for (const topic of TOPICS) groups.set(topic.group, [...(groups.get(topic.group) ?? []), topic]);
  return [...groups.entries()];
})();
