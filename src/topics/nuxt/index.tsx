/**
 * Topic: Nuxt 4. Rendering modes, data fetching, plugins/modules/middleware, server routes and hydration.
 */
import { useState } from 'react';
import {
  Analogy,
  Callout,
  CodeBlock,
  DataTable,
  FlowStepper,
  MistakeGrid,
  SegmentedControl,
  type FlowStep,
  type Lane,
  type Mistake,
  type SegmentOption,
} from '../../components/ui';
import type { Topic } from '../types';

// ───────────── Rendering modes ─────────────

type Mode = 'ssr' | 'ssg' | 'spa' | 'swr';

const RENDER_LANES: readonly Lane[] = [
  { id: 'build', label: 'Build' },
  { id: 'server', label: 'Server' },
  { id: 'browser', label: 'Browser' },
];

const MODES: Record<Mode, { label: string; like: string; steps: FlowStep[] }> = {
  ssr: {
    label: 'SSR',
    like: 'Cooked to order: fresh every time, but each guest waits for the kitchen.',
    steps: [
      { from: 'browser', to: 'server', label: 'GET /products', title: 'Request Arrives', text: 'Every visit goes to the server.' },
      { from: 'server', to: 'server', label: 'run plugins · middleware · useFetch', title: 'Server Renders', text: 'Nuxt runs your page on the server, fetches its data and renders full HTML.', colour: 'purple' },
      { from: 'server', to: 'browser', label: 'full HTML + payload', title: 'Content Shows Immediately', text: 'The browser paints real content straight away; search engines see it too.', colour: 'green' },
      { from: 'browser', to: 'browser', label: 'hydrate', title: 'Hydration', text: 'JavaScript loads and wires up the existing HTML, reusing the fetched data from the payload instead of fetching again.', colour: 'green' },
    ],
  },
  ssg: {
    label: 'SSG',
    like: 'Meals cooked ahead and kept in the fridge: instant to serve, but only as fresh as the last cook.',
    steps: [
      { from: 'build', to: 'build', label: 'nuxt generate: render every route', title: 'Render at Build Time', text: 'Pages are rendered once during the build, into plain HTML files.', colour: 'purple' },
      { from: 'build', to: 'server', label: 'upload .html to a CDN', title: 'Deploy Static Files', text: 'No Node server needed: any static host or CDN works.' },
      { from: 'browser', to: 'server', label: 'GET /products', title: 'Request', text: 'The CDN returns the pre-built file.' },
      { from: 'server', to: 'browser', label: 'pre-built HTML (instant)', title: 'Instant, Maybe Stale', text: 'Fastest possible, but data is from build time until you rebuild.', colour: 'green' },
    ],
  },
  spa: {
    label: 'SPA',
    like: 'Ingredients delivered to your door: you cook at home, so nothing’s on the plate until you do.',
    steps: [
      { from: 'browser', to: 'server', label: 'GET /products', title: 'Request', text: 'The server (or CDN) returns the same nearly empty shell for every route.' },
      { from: 'server', to: 'browser', label: '<div id="__nuxt"></div> + JS', title: 'Empty Shell', text: 'The user sees nothing (or a spinner) yet. Search engines see little.', colour: 'orange' },
      { from: 'browser', to: 'browser', label: 'download JS · render · fetch data', title: 'Browser Does Everything', text: 'JavaScript loads, renders the page and fetches data. Fine for dashboards behind a login.', colour: 'orange' },
    ],
  },
  swr: {
    label: 'SWR / ISR',
    like: 'A fridge that restocks itself: serve the cooked meal instantly, and cook a fresh one in the background now and then.',
    steps: [
      { from: 'browser', to: 'server', label: 'GET /products', title: 'Request', text: 'routeRules: { swr: 60 } or { isr: true } on this route.' },
      { from: 'server', to: 'browser', label: 'cached HTML (instant)', title: 'Serve the Cached Copy', text: 'If a cached render exists, it’s returned immediately, even if slightly old.', colour: 'green' },
      { from: 'server', to: 'server', label: 're-render in the background', title: 'Refresh Behind the Scenes', text: 'Once the copy is older than the limit, the next request triggers a fresh render for later visitors.', colour: 'purple' },
    ],
  },
};

const MODE_OPTIONS: readonly SegmentOption<Mode>[] = (Object.keys(MODES) as Mode[]).map((m) => ({ value: m, label: MODES[m].label }));

function RenderingModes() {
  const [mode, setMode] = useState<Mode>('ssr');
  const info = MODES[mode];
  return (
    <>
      <SegmentedControl label="Rendering mode" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      <p className="analogy-inline">{info.like}</p>
      <FlowStepper key={mode} lanes={RENDER_LANES} steps={info.steps} />
    </>
  );
}

function Rendering() {
  return (
    <>
      <Analogy>A restaurant deciding when to cook: to order, ahead of time, at the customer’s home, or ahead with regular restocking.</Analogy>
      <RenderingModes />
      <DataTable
        head={['Mode', 'First Content', 'SEO', 'Data Freshness', 'Good For']}
        rows={[
          ['SSR', 'Fast', '✓', 'Every request', 'Personalised or fast-changing pages'],
          ['SSG (prerender)', 'Fastest', '✓', 'Build time', 'Docs, marketing, blogs'],
          ['SPA (ssr: false)', 'Slowest', '✕', 'Every visit', 'Dashboards behind a login'],
          ['SWR / ISR', 'Fastest', '✓', 'Within N seconds', 'Product lists, catalogues'],
        ]}
      />
      <CodeBlock
        label="TypeScript · nuxt.config.ts: mix modes per route (hybrid rendering)"
        code={`
          export default defineNuxtConfig({
            routeRules: {
              '/': { prerender: true },                   // SSG
              '/blog/**': { isr: 3600 },                  // regenerate at most hourly
              '/products/**': { swr: 60 },                // cached, refreshed every minute
              '/admin/**': { ssr: false },                // SPA
              '/api/**': { cors: true, headers: { 'cache-control': 'no-store' } },
            },
          });
        `}
      />
    </>
  );
}

// ───────────── Data fetching ─────────────

function DataFetching() {
  return (
    <>
      <Analogy>
        useFetch is a waiter who fetches your order in the kitchen (server) and hands the same plate to the dining room
        (browser). Calling $fetch directly in setup sends two waiters: one on the server, one again in the browser.
      </Analogy>
      <DataTable
        head={['Use', 'When', 'Runs']}
        rows={[
          [<code>useFetch(url)</code>, 'Loading page data from an API', 'Once on the server; reused in the browser'],
          [<code>{'useAsyncData(key, () => …)'}</code>, 'Loading data with your own function (SDK, several calls)', 'Same as useFetch'],
          [<code>$fetch(url)</code>, 'Event handlers: submits, clicks, mutations', 'Only where you call it'],
          [<code>useState(key, init)</code>, 'Shared state that must survive SSR → browser', 'Serialised into the payload'],
        ]}
      />
      <CodeBlock
        label="Vue · pages/products/[id].vue"
        code={`
          <script setup lang="ts">
          const route = useRoute();

          // Fetched on the server, sent in the payload, not fetched again on hydration
          const { data: product, status, error, refresh } = await useFetch(\`/api/products/\${route.params.id}\`, {
            pick: ['id', 'name', 'price'],      // only send what the page needs
          });

          // Mutations use $fetch in an event handler
          async function addToCart() {
            await $fetch('/api/cart', { method: 'POST', body: { productId: product.value?.id } });
          }
          </script>
        `}
      />
      <Callout title="useFetch or TanStack Query?">
        <p>
          useFetch covers most page data. Reach for TanStack Query when you need a shared client cache, invalidation
          after mutations, optimistic updates or infinite lists. See the TanStack topic.
        </p>
      </Callout>
    </>
  );
}

// ───────────── Plugins, modules and middleware ─────────────

const BOOT_LANES: readonly Lane[] = [
  { id: 'build', label: 'Build' },
  { id: 'server', label: 'Server' },
  { id: 'browser', label: 'Browser' },
];

const BOOT_STEPS: readonly FlowStep[] = [
  { from: 'build', to: 'build', label: 'modules: setup() runs', title: 'Modules Run at Build Time', text: 'Modules in nuxt.config extend Nuxt itself: they add plugins, components, composables, server routes or config. They run when Nuxt starts or builds, never per request.' },
  { from: 'server', to: 'server', label: 'server/plugins/*  (Nitro)', title: 'Server Plugins Start', text: 'Nitro plugins in server/plugins run once when the server boots: database connections, hooks on every request or error.', colour: 'purple' },
  { from: 'server', to: 'server', label: 'plugins/*  ·  plugins/*.server.ts', title: 'App Plugins (Server)', text: 'For each request, Nuxt creates the app and runs plugins/ in order: shared ones and .server.ts ones. This is where you provide helpers (an API client, a query client).', colour: 'purple' },
  { from: 'server', to: 'server', label: 'middleware/*.global.ts → page middleware', title: 'Route Middleware', text: 'Global route middleware, then any named on the page (definePageMeta). Redirect with navigateTo(), or block with abortNavigation().', colour: 'orange' },
  { from: 'server', to: 'browser', label: 'render page · useFetch → HTML + payload', title: 'Render and Send', text: 'The page runs its setup and data fetching; the HTML and the payload go to the browser.', colour: 'green' },
  { from: 'browser', to: 'browser', label: 'plugins/*  ·  plugins/*.client.ts → hydrate', title: 'App Plugins (Browser)', text: 'In the browser, plugins run again (shared and .client.ts ones), then the app hydrates. Client-only libraries (charts, analytics) belong in .client.ts plugins.', colour: 'green' },
  { from: 'browser', to: 'browser', label: 'navigate → middleware → page', title: 'Later Navigation', text: 'Clicking links doesn’t reload: route middleware runs in the browser, then the new page fetches its data.', colour: 'green' },
];

function Extending() {
  return (
    <>
      <Analogy>
        Modules are renovations to the building (done once, before opening). Plugins are the staff briefing at the
        start of every shift. Middleware is the host at the door deciding who goes to which table.
      </Analogy>
      <FlowStepper lanes={BOOT_LANES} steps={BOOT_STEPS} />
      <DataTable
        head={['', 'Module', 'Plugin', 'Route Middleware', 'Server Middleware']}
        rows={[
          ['Lives in', <code>modules/ or npm</code>, <code>app/plugins/</code>, <code>app/middleware/</code>, <code>server/middleware/</code>],
          ['Runs', 'At build / dev start', 'Each app start (server request, browser load)', 'Each page navigation', 'Each HTTP request to Nitro'],
          ['Use it to', 'Add features to Nuxt itself', 'Provide helpers, set up libraries', 'Auth redirects, guards', 'Logging, headers, API auth'],
          ['Defined with', <code>defineNuxtModule</code>, <code>defineNuxtPlugin</code>, <code>defineNuxtRouteMiddleware</code>, <code>defineEventHandler</code>],
        ]}
      />
      <CodeBlock
        label="TypeScript · app/plugins/api.ts: a typed API client for the whole app"
        code={`
          export default defineNuxtPlugin(() => {
            const config = useRuntimeConfig();
            const token = useCookie('token');

            const api = $fetch.create({
              baseURL: config.public.apiBase,
              onRequest({ options }) {
                if (token.value) options.headers.set('Authorization', \`Bearer \${token.value}\`);
              },
              async onResponseError({ response }) {
                if (response.status === 401) await navigateTo('/login');
              },
            });

            return { provide: { api } };   // use as const { $api } = useNuxtApp()
          });
        `}
      />
      <CodeBlock
        label="TypeScript · app/middleware/auth.global.ts"
        code={`
          export default defineNuxtRouteMiddleware((to) => {
            const { loggedIn } = useUserSession();       // your own composable
            if (to.meta.public) return;                  // definePageMeta({ public: true })
            if (!loggedIn.value) return navigateTo(\`/login?next=\${encodeURIComponent(to.fullPath)}\`);
          });
        `}
      />
      <CodeBlock
        label="TypeScript · plugin order and environment"
        code={`
          // app/plugins/analytics.client.ts   → browser only
          // app/plugins/db.server.ts          → server only
          // app/plugins/01.sentry.ts          → number prefixes control order

          export default defineNuxtPlugin({
            name: 'query',
            enforce: 'pre',                     // or dependsOn: ['sentry']
            parallel: true,                     // don't block other plugins
            setup(nuxtApp) { /* … */ },
          });
        `}
      />
      <CodeBlock
        label="TypeScript · modules/hello/index.ts: a tiny local module"
        code={`
          import { defineNuxtModule, addPlugin, addServerHandler, createResolver } from '@nuxt/kit';

          export default defineNuxtModule({
            meta: { name: 'hello', configKey: 'hello' },
            defaults: { greeting: 'Hi' },
            setup(options, nuxt) {
              const { resolve } = createResolver(import.meta.url);
              nuxt.options.runtimeConfig.public.greeting = options.greeting;
              addPlugin(resolve('./runtime/plugin'));
              addServerHandler({ route: '/api/hello', handler: resolve('./runtime/server/hello') });
            },
          });
        `}
      />
    </>
  );
}

// ───────────── Server routes ─────────────

function Server() {
  return (
    <>
      <Analogy>The server/ folder is the restaurant’s own kitchen: small APIs that ship with your app, no separate backend needed.</Analogy>
      <CodeBlock
        label="TypeScript · server/api/products/[id].get.ts"
        code={`
          export default defineEventHandler(async (event) => {
            const id = getRouterParam(event, 'id');
            const config = useRuntimeConfig(event);          // server-only secrets live here

            const product = await $fetch(\`\${config.backendUrl}/products/\${id}\`, {
              headers: { Authorization: \`Bearer \${config.backendToken}\` },
            });
            if (!product) throw createError({ statusCode: 404, statusMessage: 'Product not found' });
            return product;
          });
        `}
      />
      <DataTable
        head={['Config', 'Visible In', 'Set With Env Var']}
        rows={[
          [<code>runtimeConfig.backendToken</code>, 'Server only', <code>NUXT_BACKEND_TOKEN</code>],
          [<code>runtimeConfig.public.apiBase</code>, 'Server and browser', <code>NUXT_PUBLIC_API_BASE</code>],
        ]}
      />
      <p className="muted">
        Nuxt 4 puts app code in <code>app/</code>, server code in <code>server/</code>, and code both can import in{' '}
        <code>shared/</code>.
      </p>
    </>
  );
}

// ───────────── Hydration ─────────────

function Hydration() {
  return (
    <>
      <Analogy>
        The server sends a fully painted house; hydration wires up the electricity. If the browser’s blueprint doesn’t
        match the paint (a different date, a random number), the wiring goes to the wrong rooms: a hydration mismatch.
      </Analogy>
      <DataTable
        head={['Cause', 'Fix']}
        rows={[
          [<><code>new Date()</code>, <code>Math.random()</code>, locale formatting</>, 'Compute once on the server and pass it via useState, or render it client-side'],
          ['window, localStorage, document', 'Read them in onMounted, or wrap the part in <ClientOnly>'],
          ['Different auth state on server and client', 'Read the session from a cookie on both sides'],
          ['Invalid HTML nesting (div inside p)', 'Fix the markup: browsers rewrite it, so trees differ'],
        ]}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: '$fetch in setup', severity: 'High', like: 'Two waiters fetching the same order.', fix: 'Use useFetch / useAsyncData for page data; $fetch for events.' },
  { name: 'Secrets in runtimeConfig.public', severity: 'Critical', like: 'Writing the safe code on the menu.', fix: 'Keep secrets at the top level of runtimeConfig (server only).' },
  { name: 'Global state in module scope', severity: 'High', like: 'One shared notepad for every customer: users see each other’s data on the server.', fix: 'Use useState or Pinia, which are per request.' },
  { name: 'Browser-only libraries in shared plugins', severity: 'Medium', like: 'Asking the kitchen to use the dining room’s candles.', fix: 'Name the plugin .client.ts, or load it in onMounted.' },
  { name: 'Huge payloads', severity: 'Medium', like: 'Sending the whole pantry with each plate.', fix: 'Use pick / transform in useFetch to send only what the page uses.' },
  { name: 'One rendering mode for everything', severity: 'Medium', like: 'Cooking every dish to order, even the bread.', fix: 'Use routeRules: prerender static pages, SWR for lists, SSR for personal pages.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://nuxt.com/docs/getting-started/introduction" target="_blank" rel="noreferrer">Nuxt Docs</a>, 'The official guide'],
        [<a href="https://nuxt.com/docs/guide/concepts/rendering" target="_blank" rel="noreferrer">Rendering Modes</a>, 'Universal, client-side and hybrid rendering'],
        [<a href="https://nuxt.com/docs/guide/going-further/modules" target="_blank" rel="noreferrer">Module Author Guide</a>, 'Writing your own modules'],
        [<a href="https://nuxt.com/modules" target="_blank" rel="noreferrer">Nuxt Modules</a>, 'Browse community and official modules'],
        [<a href="https://nitro.build/" target="_blank" rel="noreferrer">Nitro</a>, 'The server engine behind server/'],
      ]}
    />
  );
}

const nuxt: Topic = {
  id: 'nuxt',
  title: 'Nuxt',
  badge: { text: 'NX', color: '#00dc82' },
  group: 'Frontend',
  summary: 'Nuxt 4: rendering modes, data fetching, plugins, modules, middleware and server routes.',
  updated: 'December 2026',
  sections: [
    { id: 'rendering', title: 'Rendering Modes', summary: 'SSR, SSG, SPA and SWR, animated; mix them per route.', keywords: 'ssr ssg spa swr isr hybrid rendering routerules prerender universal', Content: Rendering },
    { id: 'data', title: 'Data Fetching', summary: 'useFetch, useAsyncData, $fetch and useState.', keywords: 'usefetch useasyncdata $fetch usestate payload double fetch data', Content: DataFetching },
    { id: 'extending', title: 'Plugins, Modules and Middleware', summary: 'What runs when, and where, from build to navigation.', keywords: 'plugin plugins module modules middleware route middleware definenuxtplugin definenuxtmodule provide client server order enforce nuxt kit', Content: Extending },
    { id: 'server', title: 'Server Routes and Config', summary: 'Nitro APIs, runtimeConfig and the Nuxt 4 folders.', keywords: 'server api nitro defineeventhandler runtimeconfig env app shared directory nuxt 4', Content: Server },
    { id: 'hydration', title: 'Hydration Mismatches', summary: 'Why the server and browser disagree, and fixes.', keywords: 'hydration mismatch clientonly onmounted date random window', Content: Hydration },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common Nuxt mistakes.', keywords: 'mistakes fetch secrets global state payload', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs, modules and Nitro.', keywords: 'links nuxt docs modules nitro', Content: Reading },
  ],
};

export default nuxt;
