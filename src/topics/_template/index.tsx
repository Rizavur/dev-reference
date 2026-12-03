/**
 * Template for a new topic. Copy this folder, rename it, then register it in index.ts.
 *
 * Building blocks (from ../components/ui):
 *   <Callout tone="tip" | "warn" | "danger" title="…">…</Callout>
 *   <CodeBlock label="TypeScript" code={`…`} />
 *   <DataTable head={['A', 'B']} rows={[['1', '2']]} />
 *   <Glossary items={[['term', 'meaning']]} />
 *   <Disclosure title="…" tag="High">…</Disclosure>
 *   <SegmentedControl label="…" options={…} value={…} onChange={…} />
 * Inline code is plain <code>. Interactive widgets go in ../components, one per file.
 */
import { Callout } from '../../components/ui';
import type { Topic } from '../types';

function Basics() {
  return (
    <>
      <div className="prose">
        <p>
          Write here. Use <code>inline code</code> for names and values.
        </p>
      </div>
      <Callout title="Remember">
        <p>The key point.</p>
      </Callout>
    </>
  );
}

const template: Topic = {
  id: 'my-topic', // used in the URL: #my-topic
  title: 'My Topic',
  badge: { text: 'MT', color: '#0a84ff' },
  group: 'Web',
  summary: 'One sentence on what this topic covers.',
  updated: 'Month Year',
  sections: [
    {
      id: 'basics',
      title: 'The Basics',
      summary: 'One line shown under the section title.',
      keywords: 'words people might search for',
      Content: Basics,
    },
  ],
};

export default template;
