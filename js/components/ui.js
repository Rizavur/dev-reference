// Small building blocks shared by every topic.

import { html, useState } from '../lib/react.js';

/** A highlighted note. tone: 'tip' | 'warn' | 'danger' */
export function Callout({ tone = 'tip', title, children }) {
  return html`
    <aside className=${`callout callout-${tone}`}>
      ${title && html`<strong>${title}</strong>`}
      <div>${children}</div>
    </aside>
  `;
}

/** A code sample with a Copy button. */
export function Code({ lang = '', children }) {
  const [copied, setCopied] = useState(false);
  const text = String(children).trim();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard refused: the reader can still select the text */
    }
  }

  return html`
    <div className="code">
      <div className="code-bar">
        <span>${lang}</span>
        <button className="ghost small" onClick=${copy}>${copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre><code>${text}</code></pre>
    </div>
  `;
}

/**
 * A simple table. `rows` is an array of arrays.
 * On phones each row stacks, with the column name beside each cell.
 */
export function Table({ head, rows }) {
  return html`
    <div className="table-wrap">
      <table className="stack">
        <thead><tr>${head.map((h) => html`<th key=${h}>${h}</th>`)}</tr></thead>
        <tbody>
          ${rows.map(
            (row, i) => html`
              <tr key=${i}>
                ${row.map((cell, j) => html`<td key=${j} data-l=${head[j]}>${cell}</td>`)}
              </tr>
            `,
          )}
        </tbody>
      </table>
    </div>
  `;
}

/** A definition list for glossaries: items = [[term, meaning], ...] */
export function Glossary({ items }) {
  return html`
    <dl className="glossary">
      ${items.map(
        ([term, meaning]) => html`
          <div key=${term}>
            <dt>${term}</dt>
            <dd>${meaning}</dd>
          </div>
        `,
      )}
    </dl>
  `;
}

/** Inline code */
export const C = ({ children }) => html`<code className="inline">${children}</code>`;

/** Expandable item, used for attacks, FAQs and so on. */
export function Expand({ title, tag, children }) {
  return html`
    <details className="expand">
      <summary>
        <span>${title}</span>
        ${tag && html`<span className="tag">${tag}</span>`}
      </summary>
      <div className="expand-body">${children}</div>
    </details>
  `;
}
