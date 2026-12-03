/** Topic: regular expressions. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { RegexPlayground } from './RegexPlayground';

function Stencil() {
  return (
    <>
      <Analogy>
        A regular expression is a stencil you slide along the text: wherever the shape fits, that’s a match. <code>\d</code>{' '}
        is a hole shaped like any digit; <code>{'{4}'}</code> says “four of those in a row”.
      </Analogy>
      <RegexPlayground />
    </>
  );
}

function CheatSheet() {
  return (
    <>
      <DataTable
        head={['Pattern', 'Matches', 'Example']}
        rows={[
          [<code>.</code>, 'Any character except a line break', <code>c.t → cat, cut</code>],
          [<code>\d \w \s</code>, 'Digit, word character, whitespace', <code>\d\d → 42</code>],
          [<code>\D \W \S</code>, 'The opposites', <code>\S+ → hello</code>],
          [<code>[abc] [a-z]</code>, 'One of these characters', <code>[aeiou] → a vowel</code>],
          [<code>[^abc]</code>, 'Any character except these', <code>[^0-9] → a non-digit</code>],
          [<code>^ $</code>, 'Start and end', <code>^Hi$ → exactly “Hi”</code>],
          [<code>\b</code>, 'Word boundary', <code>\bcat\b → cat, not catalog</code>],
          [<code>a|b</code>, 'Either side', <code>cat|dog</code>],
        ]}
      />
      <DataTable
        head={['Quantifier', 'How Many', 'Lazy Version']}
        rows={[
          [<code>*</code>, 'Zero or more', <code>*?</code>],
          [<code>+</code>, 'One or more', <code>+?</code>],
          [<code>?</code>, 'Zero or one (optional)', <code>??</code>],
          [<code>{'{3}'}</code>, 'Exactly 3', '—'],
          [<code>{'{2,5}'}</code>, 'Between 2 and 5', <code>{'{2,5}?'}</code>],
          [<code>{'{2,}'}</code>, '2 or more', <code>{'{2,}?'}</code>],
        ]}
      />
    </>
  );
}

function Greedy() {
  return (
    <>
      <Analogy>
        Greedy is a hungry stencil: it stretches as far as it can, then backs off. Lazy stops at the first place that
        fits.
      </Analogy>
      <DataTable
        head={['Pattern on “<b>bold</b>”', 'Matches']}
        rows={[
          [<code>{'<.+>'}</code>, <code>{'<b>bold</b>'}</code>],
          [<code>{'<.+?>'}</code>, <code>{'<b>'}</code>],
          [<code>{'<[^>]+>'}</code>, <code>{'<b>'}</code>],
        ]}
      />
      <Callout title="Try It Above">
        <p>Tap “Greedy”, then “Lazy”, and watch the highlighted matches change.</p>
      </Callout>
    </>
  );
}

function Groups() {
  return (
    <DataTable
      head={['Syntax', 'Does', 'Example']}
      rows={[
        [<code>(abc)</code>, 'Group and capture as $1, $2…', <code>(\d+)-(\d+)</code>],
        [<code>{'(?<name>abc)'}</code>, 'Capture with a name', <code>{'(?<year>\\d{4})'}</code>],
        [<code>(?:abc)</code>, 'Group without capturing', <code>(?:ab)+</code>],
        [<code>\1</code>, 'The same text as group 1 again', <code>(\w)\1 → “ll” in hello</code>],
        [<code>(?=abc)</code>, 'Followed by (not consumed)', <code>\d+(?=px)</code>],
        [<code>(?!abc)</code>, 'Not followed by', <code>foo(?!bar)</code>],
        [<code>{'(?<=abc)'}</code>, 'Preceded by', <code>{'(?<=\\$)\\d+'}</code>],
      ]}
    />
  );
}

function Recipes() {
  return (
    <>
      <CodeBlock
        label="TypeScript"
        code={`
          const date = /(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})/;

          // Test
          date.test('2026-12-03');                                  // true

          // Extract with named groups
          const { year, month } = '2026-12-03'.match(date)?.groups ?? {};

          // Find all (needs the g flag)
          const all = [...text.matchAll(/#[0-9a-f]{6}\\b/gi)].map((m) => m[0]);

          // Replace using groups
          '2026-12-03'.replace(date, '$<day>/$<month>/$<year>');   // "03/12/2026"

          // Escape user input before putting it in a pattern
          const escape = (s: string) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
        `}
      />
      <CodeBlock
        label="Python"
        code={`
          import re

          date = re.compile(r"(?P<year>\\d{4})-(?P<month>\\d{2})-(?P<day>\\d{2})")
          m = date.search("Due 2026-12-03")
          m["year"] if m else None                  # '2026'
          date.findall(text)                         # all matches
          date.sub(r"\\g<day>/\\g<month>/\\g<year>", "2026-12-03")
        `}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Catastrophic backtracking', severity: 'Critical', like: 'A stencil that tries every possible stretch: (a+)+$ on “aaaa…!” can hang a server.', fix: 'Avoid nested quantifiers; cap input length; use a linear-time engine (RE2) for user patterns.' },
  { name: 'Unescaped user input', severity: 'High', like: 'Letting someone draw on your stencil.', fix: 'Escape special characters before building a pattern from input.' },
  { name: 'Forgetting anchors', severity: 'High', like: 'Checking a password contains a digit, when you meant “is only digits”.', fix: 'Use ^ and $ when validating a whole value.' },
  { name: 'Unescaped dot', severity: 'Medium', like: 'example.com also matching “exampleXcom”.', fix: 'Write \\. for a literal dot.' },
  { name: 'Parsing HTML or JSON', severity: 'Medium', like: 'Using a stencil to read a tree.', fix: 'Use a real parser; regex for small, flat text only.' },
  { name: 'Perfect email validation', severity: 'Medium', like: 'A stencil for every possible street address on Earth.', fix: 'Check for something@something.something, then send a confirmation email.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://regex101.com/" target="_blank" rel="noreferrer">regex101</a>, 'Test patterns with a step-by-step debugger'],
        [<a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions" target="_blank" rel="noreferrer">MDN: Regular Expressions</a>, 'The JavaScript reference'],
        [<a href="https://www.regular-expressions.info/" target="_blank" rel="noreferrer">Regular-Expressions.info</a>, 'Deep tutorials, including differences between languages'],
      ]}
    />
  );
}

const regex: Topic = {
  id: 'regex',
  title: 'Regular Expressions',
  badge: { text: '.*', color: '#a2845e' },
  group: 'Tools',
  summary: 'Patterns for finding, checking and replacing text, explained in plain English.',
  updated: 'December 2026',
  sections: [
    { id: 'stencil', title: 'The Stencil', summary: 'A live playground that explains your pattern.', keywords: 'regex regular expression playground tester match highlight explain', Content: Stencil },
    { id: 'cheat-sheet', title: 'Cheat Sheet', summary: 'Characters, classes, anchors and quantifiers.', keywords: 'cheat sheet syntax dot digit word whitespace class anchor boundary quantifier', Content: CheatSheet },
    { id: 'greedy', title: 'Greedy vs Lazy', summary: 'Why <.+> grabs too much.', keywords: 'greedy lazy non-greedy backtracking', Content: Greedy },
    { id: 'groups', title: 'Groups and Lookarounds', summary: 'Capturing parts, and matching by context.', keywords: 'group capture named group non-capturing backreference lookahead lookbehind', Content: Groups },
    { id: 'recipes', title: 'Code Recipes', summary: 'TypeScript and Python.', keywords: 'code example javascript typescript python test match matchall replace escape', Content: Recipes },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Six ways regexes go wrong.', keywords: 'mistakes redos catastrophic backtracking escape anchor html email', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Testers and references.', keywords: 'links regex101 mdn regular-expressions.info', Content: Reading },
  ],
};

export default regex;
