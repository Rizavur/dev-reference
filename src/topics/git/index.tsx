/** Topic: Git recovery: undoing things without panic. */
import { Analogy, Callout, CodeBlock, DataTable, MistakeGrid, type Mistake } from '../../components/ui';
import type { Topic } from '../types';
import { GitRescue } from './GitRescue';

function Rescue() {
  return (
    <>
      <Analogy>
        Branches are sticky notes on commits, not folders. Most “disasters” only moved a note, and the reflog is the
        security camera that saw where every note has been.
      </Analogy>
      <GitRescue />
    </>
  );
}

function ThreeAreas() {
  return (
    <>
      <Analogy>
        A letter on your desk (working files), in the envelope (staging), and posted (a commit). Each undo command
        moves things between these.
      </Analogy>
      <DataTable
        head={['Command', 'Branch Pointer', 'Staging', 'Your Files']}
        rows={[
          [<code>git restore file</code>, '—', '—', 'Reset to the staged copy'],
          [<code>git restore --staged file</code>, '—', 'Reset to last commit', 'Untouched'],
          [<code>git reset --soft X</code>, 'Moves to X', 'Untouched', 'Untouched'],
          [<code>git reset X</code> /* mixed */, 'Moves to X', 'Reset to X', 'Untouched'],
          [<code>git reset --hard X</code>, 'Moves to X', 'Reset to X', 'Reset to X (edits lost)'],
          [<code>git revert X</code>, 'New commit added', 'Untouched', 'Updated by the new commit'],
        ]}
      />
    </>
  );
}

function Reflog() {
  return (
    <>
      <Analogy>The reflog is a diary of everywhere HEAD has been on your machine, kept for about 90 days.</Analogy>
      <CodeBlock
        label="Terminal · reading the reflog"
        code={`
          $ git reflog
          4e1f2a9 HEAD@{0}: reset: moving to HEAD~3
          9f2c1ab HEAD@{1}: commit: Add checkout page      ← what you want back
          b31d77e HEAD@{2}: commit: Fix cart total

          $ git reset --hard 9f2c1ab      # or: git branch rescue 9f2c1ab
        `}
      />
      <Callout title="Rule of Thumb">
        <p>
          If it was ever committed, it can almost always be found. Work that was never committed or stashed can’t. So
          commit (or <code>git stash</code>) before anything risky.
        </p>
      </Callout>
    </>
  );
}

function Pushed() {
  return (
    <>
      <Analogy>Before pushing, history is your draft: rewrite freely. After pushing, it’s a printed newspaper: print a correction.</Analogy>
      <DataTable
        head={['', 'Not Pushed Yet', 'Already Pushed']}
        rows={[
          ['Undo a commit', <code>git reset</code>, <code>git revert</code>],
          ['Fix the last commit', <code>git commit --amend</code>, 'A new fix-up commit'],
          ['Tidy several commits', <code>git rebase -i</code>, 'Only on your own branch, then force-push with lease'],
        ]}
      />
      <CodeBlock
        label="Terminal · if you must rewrite a pushed branch of your own"
        code={`
          git push --force-with-lease   # refuses if someone else pushed in the meantime
        `}
      />
    </>
  );
}

function Everyday() {
  return (
    <DataTable
      head={['I Want To', 'Command']}
      rows={[
        ['Park my changes for a moment', <code>git stash push -m "wip"</code>],
        ['Bring them back', <code>git stash pop</code>],
        ['Stop a merge or rebase that went wrong', <code>git merge --abort</code>],
        ['', <code>git rebase --abort</code>],
        ['Copy one commit onto this branch', <code>git cherry-pick 9f2c1ab</code>],
        ['Find which commit broke something', <code>git bisect start</code>],
        ['See what a commit changed', <code>git show 9f2c1ab</code>],
        ['Delete untracked files (preview first!)', <code>git clean -n</code>],
      ]}
    />
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Plain --force on shared branches', severity: 'Critical', like: 'Reprinting yesterday’s newspaper and shredding everyone’s copy.', fix: 'Use revert on shared branches; --force-with-lease only on your own.' },
  { name: 'reset --hard with uncommitted work', severity: 'High', like: 'Clearing your desk into the bin, unread letters included.', fix: 'Commit or git stash first.' },
  { name: 'git clean -fd without looking', severity: 'High', like: 'Emptying every drawer that isn’t on the inventory.', fix: 'Run git clean -n first to preview.' },
  { name: 'Amending a pushed commit', severity: 'Medium', like: 'Editing a letter after it’s been posted: the copies no longer match.', fix: 'Add a new commit instead.' },
  { name: 'Panicking and recloning', severity: 'Medium', like: 'Moving house because you lost your keys inside it.', fix: 'Check git reflog first; it’s almost always there.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://ohshitgit.com/" target="_blank" rel="noreferrer">Oh Shit, Git!?!</a>, 'Plain-English fixes for common messes'],
        [<a href="https://git-scm.com/book/en/v2/Git-Tools-Reset-Demystified" target="_blank" rel="noreferrer">Reset Demystified</a>, 'The Pro Git chapter on the three trees'],
        [<a href="https://learngitbranching.js.org/" target="_blank" rel="noreferrer">Learn Git Branching</a>, 'An interactive game for branching and rebasing'],
      ]}
    />
  );
}

const git: Topic = {
  id: 'git',
  title: 'Git Recovery',
  badge: { text: 'GIT', color: '#f05032' },
  group: 'Tools',
  summary: 'Undoing commits, rescuing branches, and getting back work you thought was lost.',
  updated: 'December 2026',
  sections: [
    { id: 'rescue', title: 'Rescue Me', summary: 'Pick what you want to do, then watch the commit graph change.', keywords: 'undo commit reset soft hard revert amend reflog recover deleted branch unstage discard restore', Content: Rescue },
    { id: 'three-areas', title: 'Desk, Envelope, Post', summary: 'What each undo command touches.', keywords: 'working directory staging index head three trees reset mixed soft hard restore', Content: ThreeAreas },
    { id: 'reflog', title: 'The Reflog', summary: 'Git’s security camera.', keywords: 'reflog lost commit recover head@{1}', Content: Reflog },
    { id: 'pushed', title: 'Pushed or Not?', summary: 'Rewrite drafts, correct the newspaper.', keywords: 'pushed force push force-with-lease revert rebase amend shared branch', Content: Pushed },
    { id: 'everyday', title: 'Everyday Escapes', summary: 'Stash, abort, cherry-pick, bisect.', keywords: 'stash pop merge abort rebase abort cherry-pick bisect clean show', Content: Everyday },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Five ways to really lose work, and how not to.', keywords: 'mistakes force push reset hard clean amend', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'Guides and a game.', keywords: 'links pro git learn branching oh shit git', Content: Reading },
  ],
};

export default git;
