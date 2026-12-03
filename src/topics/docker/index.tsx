/** Topic: Docker for Node apps. Layers and caching, multi-stage builds, Compose. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { LayerCache } from './LayerCache';

function Lasagne() {
  return (
    <>
      <Analogy>
        An image is a lasagne: each Dockerfile line adds a layer. Change a layer and everything stacked above it must be
        remade, while layers below are reused from the fridge (the build cache). So put things that rarely change at
        the bottom.
      </Analogy>
      <LayerCache />
      <DataTable
        head={['Term', 'Means', 'Like']}
        rows={[
          ['Image', 'A read-only, layered snapshot of an app and everything it needs', 'A frozen ready meal'],
          ['Container', 'A running instance of an image, with its own writable layer', 'One heated-up portion'],
          ['Registry', 'Where images are stored and shared (ECR, Docker Hub, GHCR)', 'The supermarket freezer'],
          ['Volume', 'Storage that outlives containers', 'A lunchbox you keep'],
        ]}
      />
    </>
  );
}

function MultiStage() {
  return (
    <>
      <Analogy>Multi-stage builds cook in a big messy kitchen, then serve only the finished dish on a clean plate.</Analogy>
      <CodeBlock
        label="Dockerfile · NestJS (or any Node API), multi-stage"
        code={`
          # syntax=docker/dockerfile:1

          # ---- build stage: has dev dependencies and source ----
          FROM node:24-alpine AS build
          WORKDIR /app
          COPY package.json package-lock.json ./
          RUN --mount=type=cache,target=/root/.npm npm ci
          COPY . .
          RUN npm run build && npm prune --omit=dev

          # ---- runtime stage: only what's needed to run ----
          FROM node:24-alpine AS runtime
          ENV NODE_ENV=production
          WORKDIR /app
          COPY --from=build --chown=node:node /app/node_modules ./node_modules
          COPY --from=build --chown=node:node /app/dist ./dist
          COPY --from=build --chown=node:node /app/package.json ./
          # never run as root
          USER node
          EXPOSE 3000
          HEALTHCHECK CMD wget -qO- http://localhost:3000/health || exit 1
          CMD ["node", "dist/main.js"]
        `}
      />
      <CodeBlock
        label=".dockerignore"
        code={`
          node_modules
          dist
          .git
          .env*
          coverage
          *.log
        `}
      />
      <DataTable
        head={['Image', 'Typical Size']}
        rows={[
          ['node:24 + source + dev dependencies', '~1.2 GB'],
          ['node:24-alpine, multi-stage, production deps only', '~150–250 MB'],
          ['Distroless node, multi-stage', '~120–200 MB, and no shell to exploit'],
        ]}
      />
    </>
  );
}

function Compose() {
  return (
    <>
      <Analogy>Compose is the dinner-party plan: which dishes, in what order, sharing which table.</Analogy>
      <CodeBlock
        label="YAML · compose.yaml for local development"
        code={`
          services:
            api:
              build: .
              ports: ["3000:3000"]
              environment:
                DATABASE_URL: postgresql://app:app@db:5432/app   # "db" is the service name
                REDIS_URL: redis://cache:6379
              depends_on:
                db: { condition: service_healthy }

            db:
              image: postgres:17
              environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: app, POSTGRES_DB: app }
              volumes: [pgdata:/var/lib/postgresql/data]
              healthcheck:
                test: ["CMD-SHELL", "pg_isready -U app"]
                interval: 5s

            cache:
              image: redis:8

          volumes:
            pgdata:
        `}
      />
    </>
  );
}

function Commands() {
  return (
    <DataTable
      head={['I Want To', 'Command']}
      rows={[
        ['Build and tag an image', <code>docker build -t orders-api:1.4.0 .</code>],
        ['Run it', <code>docker run -p 3000:3000 --env-file .env orders-api:1.4.0</code>],
        ['Start everything in Compose', <code>docker compose up -d --build</code>],
        ['Follow a service’s logs', <code>docker compose logs -f api</code>],
        ['Open a shell in a container', <code>docker compose exec api sh</code>],
        ['See what’s taking space', <code>docker system df</code>],
        ['Clean up unused images', <code>docker image prune -a</code>],
        ['See a layer-by-layer size breakdown', <code>docker history orders-api:1.4.0</code>],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Secrets baked into the image', severity: 'Critical', like: 'Freezing the house key inside the lasagne you hand out.', fix: 'Pass secrets at runtime (env, secrets manager); use --mount=type=secret at build.' },
  { name: 'Running as root', severity: 'High', like: 'Giving every waiter the master key.', fix: 'USER node (or another non-root user).' },
  { name: 'COPY . . before installing', severity: 'High', like: 'Remaking the whole lasagne because you changed the garnish.', fix: 'Copy the lockfile, install, then copy the source.' },
  { name: 'No .dockerignore', severity: 'Medium', like: 'Packing the whole kitchen, bins included.', fix: 'Exclude node_modules, .git, .env and build output.' },
  { name: 'Using :latest in production', severity: 'Medium', like: '“Whatever’s in the freezer today.”', fix: 'Pin versions (node:24-alpine) and tag your images with versions or commit SHAs.' },
  { name: 'Storing data in the container', severity: 'Medium', like: 'Keeping leftovers on the plate you’re about to wash.', fix: 'Use volumes or a managed database.' },
];

function Mistakes() {
  return (
    <>
      <MistakeGrid items={MISTAKES} />
      <Callout title="Scan Your Images">
        <p>Run <code>docker scout cves</code> or Trivy in CI to catch known vulnerabilities in base images and dependencies.</p>
      </Callout>
    </>
  );
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://docs.docker.com/build/cache/" target="_blank" rel="noreferrer">Docker Build Cache</a>, 'Exactly how layer caching works'],
        [<a href="https://docs.docker.com/build/building/multi-stage/" target="_blank" rel="noreferrer">Multi-Stage Builds</a>, 'Smaller, safer images'],
        [<a href="https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md" target="_blank" rel="noreferrer">Node Docker Best Practices</a>, 'From the official Node image maintainers'],
        [<a href="https://docs.docker.com/compose/" target="_blank" rel="noreferrer">Docker Compose</a>, 'Multi-container setups'],
      ]}
    />
  );
}

const docker: Topic = {
  id: 'docker',
  title: 'Docker',
  badge: { text: 'DK', color: '#2496ed' },
  group: 'Infra & DevOps',
  summary: 'Images, layers and caching, multi-stage builds and Compose for Node apps.',
  updated: 'December 2026',
  sections: [
    { id: 'lasagne', title: 'Layers and the Build Cache', summary: 'See which layers rebuild after a change.', keywords: 'docker image container layer cache dockerfile order registry volume', Content: Lasagne },
    { id: 'multi-stage', title: 'Multi-Stage Builds', summary: 'Build big, ship small.', keywords: 'multi-stage build dockerfile node nestjs alpine distroless dockerignore non-root healthcheck size', Content: MultiStage },
    { id: 'compose', title: 'Compose', summary: 'API, Postgres and Redis together locally.', keywords: 'docker compose services depends_on healthcheck volume postgres redis local development', Content: Compose },
    { id: 'commands', title: 'Command Cheat Sheet', summary: 'The commands you use every day.', keywords: 'commands build run logs exec prune history cheat sheet', Content: Commands },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common Docker mistakes.', keywords: 'mistakes secrets root latest dockerignore scan trivy', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Official docs.', keywords: 'links docker docs build cache compose', Content: Reading },
  ],
};

export default docker;
