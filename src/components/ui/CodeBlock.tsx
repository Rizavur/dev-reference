import { useEffect, useState } from 'react';

interface CodeBlockProps {
  /** Shown in the bar above the code, such as "Node · verify (jose)". */
  label: string;
  /** The code. Leading and trailing blank lines and common indentation are removed. */
  code: string;
}

/** Removes the indentation shared by every line, so code can be indented in source. */
function dedent(text: string): string {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)?.[0].length ?? 0);
  const shared = Math.min(...indents);
  return lines.map((l) => l.slice(shared)).join('\n');
}

/** A code sample with a Copy button. */
export function CodeBlock({ label, code }: CodeBlockProps) {
  const text = dedent(code);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard refused: the reader can still select the text.
    }
  }

  return (
    <figure className="code">
      <figcaption className="code-bar">
        <span>{label}</span>
        <button type="button" className="ghost small" onClick={copy} aria-live="polite">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre tabIndex={0}>
        <code>{text}</code>
      </pre>
    </figure>
  );
}
