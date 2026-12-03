/** Topic: TanStack, mainly TanStack Query (v5) in Vue / Nuxt, plus the rest of the family. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { QuerySimulator } from './QuerySimulator';

function Concierge() {
  return (
    <>
      <Analogy>
        TanStack Query is a concierge with a notebook. Ask for “todos” and they check the notebook first: if the note is
        recent, you get it instantly; if it’s old, you still get it instantly while they phone for an update. After you
        change something, you tell them which notes to cross out.
      </Analogy>
      <QuerySimulator />
      <Callout title="Try This">
        <p>
          Pick <strong>Infinity</strong> and <strong>Just Save</strong>, open the page, then add a todo: the screen stays
          on the old version. Switch to <strong>+ Invalidate</strong> and try again.
        </p>
      </Callout>
    </>
  );
}

function Concepts() {
  return (
    <DataTable
      head={['Concept', 'Means', 'Default (v5)']}
      rows={[
        [<code>queryKey</code>, 'The notebook page name. Same key, same cached data, shared by every component', '—'],
        [<code>staleTime</code>, 'How long data counts as fresh (no refetch)', '0: always stale'],
        [<code>gcTime</code>, 'How long unused data stays in the notebook after the last component unmounts', '5 minutes'],
        [<code>refetchOnWindowFocus</code>, 'Refetch stale data when the user returns to the tab', 'true'],
        [<code>retry</code>, 'Retries for failed queries, with backoff', '3 in the browser'],
        [<code>invalidateQueries</code>, 'Mark matching keys stale and refetch the ones on screen', '—'],
        [<code>placeholderData</code>, 'Show something (such as the previous page) while loading', '—'],
      ]}
    />
  );
}

function Mutations() {
  return (
    <>
      <Analogy>Optimistic updates are writing the change in the notebook in pencil before the office confirms it, and rubbing it out if they say no.</Analogy>
      <CodeBlock
        label="Vue · read and write todos"
        code={`
          <script setup lang="ts">
          import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';

          const queryClient = useQueryClient();

          const { data: todos, isPending, error } = useQuery({
            queryKey: ['todos'],
            queryFn: () => $fetch<Todo[]>('/api/todos'),
            staleTime: 30_000,
          });

          const addTodo = useMutation({
            mutationFn: (title: string) => $fetch<Todo>('/api/todos', { method: 'POST', body: { title } }),

            // Optimistic update: show it now, roll back on error
            onMutate: async (title) => {
              await queryClient.cancelQueries({ queryKey: ['todos'] });
              const previous = queryClient.getQueryData<Todo[]>(['todos']);
              queryClient.setQueryData<Todo[]>(['todos'], (old = []) => [...old, { id: -1, title, done: false }]);
              return { previous };
            },
            onError: (_err, _title, context) => queryClient.setQueryData(['todos'], context?.previous),

            // Either way, refetch to get the server's truth
            onSettled: () => queryClient.invalidateQueries({ queryKey: ['todos'] }),
          });
          </script>
        `}
      />
      <DataTable
        head={['Key Shape', 'Invalidating …', 'Refetches']}
        rows={[
          [<code>['todos']</code>, <code>{"{ queryKey: ['todos'] }"}</code>, 'Every todos query, any filters'],
          [<code>{"['todos', { status: 'done' }]"}</code>, <code>{"{ queryKey: ['todos', { status: 'done' }] }"}</code>, 'Only that filtered list'],
          [<code>['todo', 42]</code>, <code>{"{ queryKey: ['todo', 42], exact: true }"}</code>, 'Only todo 42'],
        ]}
      />
    </>
  );
}

function WithNuxt() {
  return (
    <>
      <Analogy>On the server, the concierge fills the notebook while rendering; the notebook is posted to the browser so it doesn’t ask again.</Analogy>
      <CodeBlock
        label="TypeScript · app/plugins/vue-query.ts (from the official SSR & Nuxt guide)"
        code={`
          import type { DehydratedState, VueQueryPluginOptions } from '@tanstack/vue-query';
          import { VueQueryPlugin, QueryClient, hydrate, dehydrate } from '@tanstack/vue-query';

          export default defineNuxtPlugin((nuxt) => {
            const vueQueryState = useState<DehydratedState | null>('vue-query');

            // A new client per request on the server: never share caches between users
            const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 5000 } } });
            nuxt.vueApp.use(VueQueryPlugin, { queryClient } satisfies VueQueryPluginOptions);

            if (import.meta.server) {
              nuxt.hooks.hook('app:rendered', () => {
                vueQueryState.value = dehydrate(queryClient);
              });
            }
            if (import.meta.client) {
              hydrate(queryClient, vueQueryState.value);
            }
          });
        `}
      />
      <CodeBlock
        label="Vue · prefetch on the server"
        code={`
          <script setup lang="ts">
          const { data, suspense } = useQuery({ queryKey: ['todos'], queryFn: fetchTodos });
          onServerPrefetch(async () => {
            await suspense();      // wait for data during SSR
          });
          </script>
        `}
      />
    </>
  );
}

function Family() {
  return (
    <>
      <Analogy>TanStack is a toolbox of “headless” parts: logic and state, with no styling, so they fit any design system.</Analogy>
      <DataTable
        head={['Library', 'Does', 'Vue?']}
        rows={[
          ['Query', 'Server-state caching, refetching, mutations', '✓ @tanstack/vue-query'],
          ['Table', 'Sorting, filtering, grouping, pagination for tables you style yourself', '✓ @tanstack/vue-table'],
          ['Virtual', 'Render only the visible rows of huge lists', '✓ @tanstack/vue-virtual'],
          ['Form', 'Type-safe form state and validation', '✓ @tanstack/vue-form'],
          ['Router', 'Fully type-safe routing with built-in data loading', '✕ React and Solid'],
          ['Start', 'Full-stack framework built on Router', '✕ React and Solid'],
        ]}
      />
      <CodeBlock
        label="Vue · a sortable TanStack Table"
        code={`
          <script setup lang="ts">
          import { useVueTable, getCoreRowModel, getSortedRowModel, FlexRender, type ColumnDef, type SortingState } from '@tanstack/vue-table';

          const columns: ColumnDef<User>[] = [
            { accessorKey: 'name', header: 'Name' },
            { accessorKey: 'email', header: 'Email' },
          ];
          const sorting = ref<SortingState>([]);

          const table = useVueTable({
            get data() { return users.value; },
            columns,
            state: { get sorting() { return sorting.value; } },
            onSortingChange: (updater) => {
              sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater;
            },
            getCoreRowModel: getCoreRowModel(),
            getSortedRowModel: getSortedRowModel(),
          });
          </script>

          <template>
            <table>
              <thead>
                <tr v-for="hg in table.getHeaderGroups()" :key="hg.id">
                  <th v-for="h in hg.headers" :key="h.id" @click="h.column.getToggleSortingHandler()?.($event)">
                    <FlexRender :render="h.column.columnDef.header" :props="h.getContext()" />
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in table.getRowModel().rows" :key="row.id">
                  <td v-for="cell in row.getVisibleCells()" :key="cell.id">
                    <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                  </td>
                </tr>
              </tbody>
            </table>
          </template>
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'One QueryClient for all SSR requests', severity: 'Critical', like: 'One notebook passed between every customer: users see each other’s data.', fix: 'Create the QueryClient inside the Nuxt plugin, per request.' },
  { name: 'Forgetting to invalidate', severity: 'High', like: 'Changing your order but never telling the concierge.', fix: 'Invalidate (or setQueryData) after every mutation.' },
  { name: 'Keys missing their inputs', severity: 'High', like: 'Filing every customer’s order on the same page.', fix: 'Put every variable the queryFn uses in the queryKey.' },
  { name: 'Copying query data into local state', severity: 'Medium', like: 'Photocopying the notebook, then wondering why the copy is out of date.', fix: 'Read from the query directly; derive with computed.' },
  { name: 'staleTime 0 everywhere', severity: 'Medium', like: 'Phoning the office every time anyone glances at the notebook.', fix: 'Set a sensible staleTime for data that rarely changes.' },
  { name: 'Using Query for client-only state', severity: 'Medium', like: 'Asking the concierge to remember which tab you have open.', fix: 'UI state belongs in refs or Pinia; Query is for server state.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://tanstack.com/query/latest/docs/framework/vue/overview" target="_blank" rel="noreferrer">TanStack Query (Vue)</a>, 'The official docs'],
        [<a href="https://tanstack.com/query/latest/docs/framework/vue/guides/ssr" target="_blank" rel="noreferrer">SSR and Nuxt Guide</a>, 'The plugin pattern above, in full'],
        [<a href="https://tkdodo.eu/blog/practical-react-query" target="_blank" rel="noreferrer">TkDodo’s Blog</a>, 'The maintainer’s deep dives; ideas apply to Vue too'],
        [<a href="https://tanstack.com/table/latest" target="_blank" rel="noreferrer">TanStack Table</a>, 'Headless tables'],
      ]}
    />
  );
}

const tanstack: Topic = {
  id: 'tanstack',
  title: 'TanStack Query & Friends',
  shortTitle: 'TanStack Query',
  badge: { text: 'TQ', color: '#ff4154' },
  group: 'Frontend',
  summary: 'Server-state caching with TanStack Query in Vue and Nuxt, plus Table, Virtual and Form.',
  updated: 'December 2026',
  sections: [
    { id: 'concierge', title: 'The Concierge’s Notebook', summary: 'Play with staleTime, refetching and mutations.', keywords: 'tanstack query vue query cache simulator stale refetch background invalidate optimistic', Content: Concierge },
    { id: 'concepts', title: 'Key Concepts', summary: 'queryKey, staleTime, gcTime and friends.', keywords: 'querykey staletime gctime cachetime retry refetchonwindowfocus placeholderdata defaults', Content: Concepts },
    { id: 'mutations', title: 'Mutations and Invalidation', summary: 'Saving data, optimistic updates and key design.', keywords: 'usemutation invalidatequeries setquerydata optimistic update rollback onmutate onsettled', Content: Mutations },
    { id: 'nuxt', title: 'With Nuxt (SSR)', summary: 'Dehydrate on the server, hydrate in the browser.', keywords: 'nuxt ssr plugin dehydrate hydrate onserverprefetch suspense vuequeryplugin', Content: WithNuxt },
    { id: 'family', title: 'The TanStack Family', summary: 'Table, Virtual, Form, Router and Start.', keywords: 'tanstack table virtual form router start headless vue', Content: Family },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six common TanStack Query mistakes.', keywords: 'mistakes shared client invalidate keys local state staletime', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Docs and the best blog on it.', keywords: 'links tanstack docs tkdodo', Content: Reading },
  ],
};

export default tanstack;
