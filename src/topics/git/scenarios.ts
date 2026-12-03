/**
 * "I want to…" rescue scenarios, each with a small commit graph before and after the command.
 */

export interface Commit {
  id: string;
  label: string;
  /** Position in the drawing. */
  col: number;
  row: 0 | 1;
  parent?: string;
  /** Not on any branch any more: only the reflog remembers it. */
  ghost?: boolean;
}

export interface Graph {
  commits: readonly Commit[];
  /** Branch name → commit id. */
  branches: Readonly<Record<string, string>>;
  /** Files with changes in each area. */
  staged: readonly string[];
  unstaged: readonly string[];
}

export interface Scenario {
  id: string;
  want: string;
  command: string;
  /** One-line plain-English effect. */
  effect: string;
  safeAfterPush: boolean;
  /** Set when the command can destroy work that isn't committed. */
  danger?: string;
  before: Graph;
  after: Graph;
}

const A: Commit = { id: 'a', label: 'A', col: 0, row: 0 };
const B: Commit = { id: 'b', label: 'B', col: 1, row: 0, parent: 'a' };
const C: Commit = { id: 'c', label: 'C', col: 2, row: 0, parent: 'b' };
const ghost = (commit: Commit): Commit => ({ ...commit, ghost: true });

const clean = { staged: [], unstaged: [] } as const;

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'undo-keep',
    want: 'Undo my last commit, keep the changes',
    command: 'git reset --soft HEAD~1',
    effect: 'main steps back one commit. C’s changes wait in the staging area, ready to recommit.',
    safeAfterPush: false,
    before: { commits: [A, B, C], branches: { main: 'c' }, ...clean },
    after: { commits: [A, B, ghost(C)], branches: { main: 'b' }, staged: ['login.ts'], unstaged: [] },
  },
  {
    id: 'undo-discard',
    want: 'Throw away my last commit completely',
    command: 'git reset --hard HEAD~1',
    effect: 'main steps back and the files match B again. C still lives in the reflog for about 90 days.',
    safeAfterPush: false,
    danger: 'Uncommitted changes are deleted for good.',
    before: { commits: [A, B, C], branches: { main: 'c' }, staged: [], unstaged: ['notes.md'] },
    after: { commits: [A, B, ghost(C)], branches: { main: 'b' }, ...clean },
  },
  {
    id: 'revert',
    want: 'Undo a commit I already pushed',
    command: 'git revert HEAD',
    effect: 'Adds a new commit that does the opposite of C. History is only added to, so teammates are fine.',
    safeAfterPush: true,
    before: { commits: [A, B, C], branches: { main: 'c' }, ...clean },
    after: {
      commits: [A, B, C, { id: 'r', label: 'C⁻¹', col: 3, row: 0, parent: 'c' }],
      branches: { main: 'r' },
      ...clean,
    },
  },
  {
    id: 'amend',
    want: 'Fix my last commit (message or a forgotten file)',
    command: 'git add forgotten.ts\ngit commit --amend -m "Better message"',
    effect: 'Replaces C with a new C′. The old C is left behind in the reflog.',
    safeAfterPush: false,
    before: { commits: [A, B, C], branches: { main: 'c' }, staged: ['forgotten.ts'], unstaged: [] },
    after: {
      commits: [A, B, { ...ghost(C), row: 1 }, { id: 'c2', label: 'C′', col: 2, row: 0, parent: 'b' }],
      branches: { main: 'c2' },
      ...clean,
    },
  },
  {
    id: 'reflog',
    want: 'I reset too far. Get it back!',
    command: 'git reflog            # find the line before the reset\ngit reset --hard HEAD@{1}',
    effect: 'The reflog records every place HEAD has been. Point main back at C and it’s as if nothing happened.',
    safeAfterPush: true,
    before: { commits: [A, B, ghost(C)], branches: { main: 'b' }, ...clean },
    after: { commits: [A, B, C], branches: { main: 'c' }, ...clean },
  },
  {
    id: 'wrong-branch',
    want: 'I committed to main, but meant a new branch',
    command: 'git branch feature        # label C as feature\ngit reset --hard HEAD~1   # move main back',
    effect: 'The commit stays; only the labels move. Then git switch feature to carry on.',
    safeAfterPush: false,
    danger: 'Commit or stash any other changes first.',
    before: { commits: [A, B, C], branches: { main: 'c' }, ...clean },
    after: { commits: [A, B, C], branches: { main: 'b', feature: 'c' }, ...clean },
  },
  {
    id: 'deleted-branch',
    want: 'Recover a branch I deleted',
    command: 'git reflog                  # find the branch’s last commit, e.g. 9f2c1ab\ngit branch feature 9f2c1ab',
    effect: 'Deleting a branch only removes the label. Put a new label on the same commit.',
    safeAfterPush: true,
    before: {
      commits: [A, B, ghost({ id: 'd', label: 'D', col: 2, row: 1, parent: 'b' })],
      branches: { main: 'b' },
      ...clean,
    },
    after: {
      commits: [A, B, { id: 'd', label: 'D', col: 2, row: 1, parent: 'b' }],
      branches: { main: 'b', feature: 'd' },
      ...clean,
    },
  },
  {
    id: 'unstage',
    want: 'Unstage a file (keep my edits)',
    command: 'git restore --staged app.ts',
    effect: 'Moves the file out of the next commit. Your edits stay in the file.',
    safeAfterPush: true,
    before: { commits: [A, B, C], branches: { main: 'c' }, staged: ['app.ts'], unstaged: [] },
    after: { commits: [A, B, C], branches: { main: 'c' }, staged: [], unstaged: ['app.ts'] },
  },
  {
    id: 'discard-file',
    want: 'Throw away my edits to a file',
    command: 'git restore app.ts',
    effect: 'The file goes back to how it is in the last commit.',
    safeAfterPush: true,
    danger: 'Those edits are gone for good: they were never committed.',
    before: { commits: [A, B, C], branches: { main: 'c' }, staged: [], unstaged: ['app.ts'] },
    after: { commits: [A, B, C], branches: { main: 'c' }, ...clean },
  },
];
