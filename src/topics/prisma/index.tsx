/**
 * Topic: Prisma ORM. Examples use Prisma 7 (the long-supported line); notes on Prisma 8 at the end.
 */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { NPlusOne } from './NPlusOne';

function Blueprint() {
  return (
    <>
      <Analogy>
        schema.prisma is the building blueprint. Migrations are numbered renovation instructions that turn the old
        building into the new one. Prisma Client is a waiter who knows the exact menu, so TypeScript catches a wrong
        order before it reaches the kitchen.
      </Analogy>
      <CodeBlock
        label="Prisma · prisma/schema.prisma"
        code={`
          generator client {
            provider = "prisma-client"
            output   = "../src/generated/prisma"     // required since Prisma 7
          }

          datasource db {
            provider = "postgresql"                  // the URL now lives in prisma.config.ts
          }

          model User {
            id        String   @id @default(uuid())
            email     String   @unique
            name      String?
            posts     Post[]
            createdAt DateTime @default(now())
          }

          model Post {
            id        Int      @id @default(autoincrement())
            title     String
            published Boolean  @default(false)
            author    User     @relation(fields: [authorId], references: [id], onDelete: Cascade)
            authorId  String

            @@index([authorId])                      // index foreign keys you filter or join on
          }
        `}
      />
      <CodeBlock
        label="TypeScript · prisma.config.ts and the client (Prisma 7)"
        code={`
          // prisma.config.ts — read by the CLI (migrate, studio, generate)
          import 'dotenv/config';
          import { defineConfig, env } from 'prisma/config';

          export default defineConfig({
            schema: 'prisma/schema.prisma',
            migrations: { path: 'prisma/migrations' },
            datasource: { url: env('DATABASE_URL') },
          });

          // src/db.ts — one client for the whole app, with a driver adapter
          import { PrismaClient } from './generated/prisma/client';
          import { PrismaPg } from '@prisma/adapter-pg';

          export const prisma = new PrismaClient({
            adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
          });
        `}
      />
    </>
  );
}

function NPlus1() {
  return (
    <>
      <Analogy>N+1 is a waiter who brings the menu, then walks back to the kitchen once for every guest’s drink.</Analogy>
      <NPlusOne />
    </>
  );
}

function Relations() {
  return (
    <DataTable
      head={['Relation', 'Schema', 'Example']}
      rows={[
        ['One-to-one', <code>profile Profile?  /  user User @relation(…) @unique</code>, 'User ↔ Profile'],
        ['One-to-many', <code>posts Post[]  /  author User @relation(fields: [authorId], …)</code>, 'User → Posts'],
        ['Many-to-many (implicit)', <code>tags Tag[]  /  posts Post[]</code>, 'Posts ↔ Tags, join table managed for you'],
        ['Many-to-many (explicit)', 'A model like PostTag with two relations', 'When the link needs its own fields (addedAt, role)'],
      ]}
    />
  );
}

function Migrations() {
  return (
    <>
      <Analogy>
        <code>migrate dev</code> is the architect drafting renovation steps in the show flat. <code>migrate deploy</code>{' '}
        is the builder applying already-approved steps in the real building, never inventing new ones.
      </Analogy>
      <DataTable
        head={['Command', 'Where', 'Does']}
        rows={[
          [<code>prisma migrate dev</code>, 'Your machine', 'Diffs the schema, writes a new SQL migration, applies it. May offer to reset data.'],
          [<code>prisma migrate deploy</code>, 'CI / production', 'Applies pending migrations in order. Never creates or resets.'],
          [<code>prisma db push</code>, 'Prototyping', 'Syncs the schema without migration files. Not for production.'],
          [<code>prisma migrate reset</code>, 'Your machine', 'Drops the database, reapplies everything, runs the seed.'],
          [<code>prisma generate</code>, 'Build step', 'Regenerates the typed client after schema changes.'],
        ]}
      />
      <h3>Renaming a Column Without Downtime (Expand, Then Contract)</h3>
      <ol className="steps">
        <li><b>Expand:</b> add the new column; deploy code that writes to both.</li>
        <li><b>Backfill:</b> copy old values into the new column.</li>
        <li><b>Switch:</b> deploy code that reads the new column.</li>
        <li><b>Contract:</b> stop writing the old column, then drop it in a later migration.</li>
      </ol>
    </>
  );
}

function Queries() {
  return (
    <>
      <CodeBlock
        label="TypeScript · everyday queries"
        code={`
          // Only the fields you need (and never the password hash)
          const users = await prisma.user.findMany({
            where: { email: { endsWith: '@gov.sg' } },
            select: { id: true, name: true, _count: { select: { posts: true } } },
            orderBy: { createdAt: 'desc' },
            take: 20,
            cursor: lastId ? { id: lastId } : undefined,
            skip: lastId ? 1 : 0,                       // cursor pagination
          });

          // Create with a relation in one go
          await prisma.user.create({
            data: { email: 'ana@example.com', posts: { create: [{ title: 'Hello' }] } },
          });

          // Upsert
          await prisma.user.upsert({
            where: { email }, update: { name }, create: { email, name },
          });
        `}
      />
      <CodeBlock
        label="TypeScript · transactions"
        code={`
          // Interactive: all-or-nothing, with logic in between. Keep it short.
          await prisma.$transaction(async (tx) => {
            const from = await tx.account.update({ where: { id: a }, data: { balance: { decrement: 100 } } });
            if (from.balance < 0) throw new Error('Insufficient funds');   // rolls everything back
            await tx.account.update({ where: { id: b }, data: { balance: { increment: 100 } } });
          });

          // Optimistic concurrency: only update if nobody changed it since you read it
          const updated = await prisma.post.updateMany({
            where: { id, version },
            data: { title, version: { increment: 1 } },
          });
          if (updated.count === 0) throw new ConflictException('Edited by someone else');
        `}
      />
    </>
  );
}

function Versions() {
  return (
    <>
      <DataTable
        head={['Version', 'Status (Dec 2026)', 'Key Points']}
        rows={[
          ['Prisma 6', 'Older', 'prisma-client-js generator, Rust query engine'],
          ['Prisma 7', 'Stable, long-term support', 'TypeScript client (no Rust engine), prisma.config.ts, driver adapters required, output path required'],
          ['Prisma 8', 'Release candidate; what npm install prisma gives', 'Rebuilt in TypeScript with a new query API and migration flow'],
        ]}
      />
      <Callout tone="warn" title="Pin Your Version">
        <p>
          Since <code>npm install prisma</code> now installs Prisma 8, pin <code>prisma</code> and{' '}
          <code>@prisma/client</code> to <code>^7</code> in existing apps until you deliberately upgrade. Prisma 7 is
          supported for 18 months after Prisma 8’s final release.
        </p>
      </Callout>
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'A new PrismaClient per request', severity: 'Critical', like: 'Hiring a new waiter for every order until the restaurant runs out of space.', fix: 'One client per process, shared (a NestJS provider or a module-level export).' },
  { name: 'migrate dev in production', severity: 'Critical', like: 'Letting the architect improvise in the occupied building.', fix: 'Run migrate deploy in CI/CD.' },
  { name: 'Returning whole rows', severity: 'High', like: 'Bringing the whole pantry to the table, including the safe.', fix: 'Use select or omit; never return password hashes or tokens.' },
  { name: 'N+1 queries', severity: 'High', like: 'One trip to the kitchen per guest.', fix: 'include / select relations, or batch with findMany({ where: { id: { in } } }).' },
  { name: 'Unindexed foreign keys', severity: 'Medium', like: 'A filing cabinet sorted by colour when you search by name.', fix: 'Add @@index on columns you filter and join on.' },
  { name: 'Long interactive transactions', severity: 'Medium', like: 'Holding the till open while you chat.', fix: 'Do slow work (HTTP calls) outside the transaction.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://www.prisma.io/docs/orm/v7" target="_blank" rel="noreferrer">Prisma 7 Docs</a>, 'Reference for the version used here'],
        [<a href="https://www.prisma.io/docs/orm/release-status" target="_blank" rel="noreferrer">Release Status</a>, 'Where Prisma 8 stands, and Prisma 7 support'],
        [<a href="https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7" target="_blank" rel="noreferrer">Upgrade to Prisma 7</a>, 'From Prisma 6'],
        [<a href="https://docs.nestjs.com/recipes/prisma" target="_blank" rel="noreferrer">NestJS + Prisma</a>, 'Using Prisma inside NestJS'],
      ]}
    />
  );
}

const prisma: Topic = {
  id: 'prisma',
  title: 'Prisma',
  badge: { text: 'PR', color: '#5a67d8' },
  group: 'Backend',
  summary: 'Schema, migrations, relations and queries with Prisma ORM, and the N+1 trap.',
  updated: 'December 2026',
  sections: [
    { id: 'blueprint', title: 'Blueprint, Renovations, Waiter', summary: 'Schema, config and client setup.', keywords: 'schema prisma model generator datasource prisma.config.ts driver adapter client setup', Content: Blueprint },
    { id: 'n-plus-1', title: 'The N+1 Problem', summary: 'Watch the queries pile up, then fix them.', keywords: 'n+1 n plus one include select queries performance loop', Content: NPlus1 },
    { id: 'relations', title: 'Relations', summary: 'One-to-one, one-to-many and many-to-many.', keywords: 'relation one-to-one one-to-many many-to-many join table relations', Content: Relations },
    { id: 'migrations', title: 'Migrations', summary: 'dev vs deploy, and changing columns safely.', keywords: 'migrate dev deploy db push reset generate expand contract rename zero downtime', Content: Migrations },
    { id: 'queries', title: 'Queries and Transactions', summary: 'Select, pagination, upsert and locking patterns.', keywords: 'findmany select pagination cursor upsert transaction optimistic concurrency version', Content: Queries },
    { id: 'versions', title: 'Prisma 7 and 8', summary: 'Which version you’re on, and what to pin.', keywords: 'version prisma 7 prisma 8 upgrade pin rust engine', Content: Versions },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common Prisma mistakes.', keywords: 'mistakes client per request migrate production select index transaction', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs and guides.', keywords: 'links prisma docs nestjs', Content: Reading },
  ],
};

export default prisma;
