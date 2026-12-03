// Template for a new topic. Copy this file, rename it, then register it in index.js.
//
// Available building blocks (from ../components/ui.js):
//   <${Callout} tone="tip|warn|danger" title="…">…<//>
//   <${Code} lang="Python">${`code here`}<//>
//   <${Table} head=${['A', 'B']} rows=${[['1', '2']]} />
//   <${Glossary} items=${[['term', 'meaning']]} />
//   <${Expand} title="…" tag="High">…<//>
//   <${C}>inline code<//>
// Interactive widgets live in ../components/ as their own files.

import { html } from '../lib/react.js';
import { Callout, Code, Table, Glossary, C, Expand } from '../components/ui.js';

export default {
  id: 'my-topic',                         // used in the URL: #my-topic
  title: 'My Topic',
  badge: { text: 'MT', color: '#0a84ff' }, // small coloured square in the sidebar
  group: 'Web',                            // sidebar group heading
  summary: 'One sentence on what this topic covers.',
  updated: 'Month Year',

  sections: [
    {
      id: 'basics',
      title: 'The Basics',
      summary: 'One line shown under the section title.',
      keywords: 'words people might search for',
      render: () => html`
        <div className="prose">
          <p>Write here. Use <${C}>inline code<//> for names and values.</p>
        </div>
        <${Callout} title="Remember">
          <p>Key point.</p>
        <//>
      `,
    },
  ],
};
