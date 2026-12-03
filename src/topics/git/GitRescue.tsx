/**
 * Pick what you want to do, then run the command and watch the commit graph change.
 * Commits and branch labels keep their identity between "before" and "after", so they slide and fade.
 */
import { useId, useState } from 'react';
import { CodeBlock } from '../../components/ui';
import { SCENARIOS, type Commit, type Graph } from './scenarios';

// Drawing geometry, in SVG units.
const COL_W = 100;
const LEFT = 50;
const ROW_Y = [70, 140] as const;
const R = 20;
const WIDTH = 460;
const HEIGHT = 175;

const x = (commit: Commit) => LEFT + commit.col * COL_W;
const y = (commit: Commit) => ROW_Y[commit.row];

/** Every commit id in either graph, so nodes animate in and out instead of popping. */
function allCommits(before: Graph, after: Graph): Commit[] {
  const seen = new Map<string, Commit>();
  for (const commit of [...before.commits, ...after.commits]) if (!seen.has(commit.id)) seen.set(commit.id, commit);
  return [...seen.values()];
}

function GraphView({ graph, ids }: { graph: Graph; ids: readonly Commit[] }) {
  const byId = new Map(graph.commits.map((c) => [c.id, c]));
  const titleId = useId();
  const branchesAt = (id: string) => Object.entries(graph.branches).filter(([, at]) => at === id).map(([name]) => name);
  const description = graph.commits
    .map((c) => `${c.label}${c.ghost ? ' (only in reflog)' : ''}${branchesAt(c.id).length ? ` ← ${branchesAt(c.id).join(', ')}` : ''}`)
    .join(', ');

  return (
    <svg className="git-graph" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={titleId}>
      <title id={titleId}>{`Commits: ${description}`}</title>
      {graph.commits.map((commit) => {
        const parent = commit.parent ? byId.get(commit.parent) : undefined;
        if (!parent) return null;
        return (
          <path
            key={`edge-${commit.id}`}
            className={`edge ${commit.ghost ? 'ghost' : ''}`}
            d={`M ${x(parent) + R} ${y(parent)} C ${x(parent) + 55} ${y(parent)}, ${x(commit) - 55} ${y(commit)}, ${x(commit) - R} ${y(commit)}`}
          />
        );
      })}

      {ids.map((template) => {
        const commit = byId.get(template.id);
        const shown = commit ?? template;
        return (
          <g
            key={template.id}
            className={`node ${commit?.ghost ? 'ghost' : ''} ${commit ? '' : 'gone'}`}
            style={{ transform: `translate(${x(shown)}px, ${y(shown)}px)` }}
          >
            <circle r={R} />
            <text dy="0.35em">{shown.label}</text>
            {commit?.ghost && (
              <text className="ghost-label" dy={R + 16}>
                reflog
              </text>
            )}
          </g>
        );
      })}

      {Object.entries(graph.branches).map(([name, at], i) => {
        const commit = byId.get(at);
        if (!commit) return null;
        const stack = Object.entries(graph.branches).filter(([, other], j) => other === at && j < i).length;
        return (
          <g
            key={`branch-${name}`}
            className={`branch-label ${name === 'main' ? 'main' : 'other'}`}
            style={{ transform: `translate(${x(commit)}px, ${y(commit) - R - 14 - stack * 24}px)` }}
          >
            <rect x={-34} y={-11} width={68} height={22} rx={11} />
            <text dy="0.35em">{name}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Areas({ graph }: { graph: Graph }) {
  return (
    <div className="areas">
      <div className="area">
        <span className="tile-kicker">Edited, Not Staged</span>
        <div className="chips">
          {graph.unstaged.length === 0 ? <span className="empty-chip">clean</span> : graph.unstaged.map((f) => <code key={f} className="file-chip">{f}</code>)}
        </div>
      </div>
      <div className="area">
        <span className="tile-kicker">Staged (Next Commit)</span>
        <div className="chips">
          {graph.staged.length === 0 ? <span className="empty-chip">empty</span> : graph.staged.map((f) => <code key={f} className="file-chip staged">{f}</code>)}
        </div>
      </div>
    </div>
  );
}

export function GitRescue() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0]?.id ?? '');
  const [ran, setRan] = useState(false);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  if (!scenario) return null;

  const graph = ran ? scenario.after : scenario.before;
  const ids = allCommits(scenario.before, scenario.after);

  return (
    <div className="git-rescue">
      <label htmlFor="git-want" className="field-label">
        I want to…
      </label>
      <select
        id="git-want"
        value={scenario.id}
        onChange={(e) => {
          setScenarioId(e.target.value);
          setRan(false);
        }}
      >
        {SCENARIOS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.want}
          </option>
        ))}
      </select>

      <div className="card">
        <div className="row between">
          <span className="tile-kicker">{ran ? 'After' : 'Before'}</span>
          <div className="row">
            <span className={`tag ${scenario.safeAfterPush ? 'c-green' : 'c-orange'}`}>
              {scenario.safeAfterPush ? 'Safe after pushing' : 'Only before pushing'}
            </span>
          </div>
        </div>
        <GraphView key={scenario.id} graph={graph} ids={ids} />
        <Areas graph={graph} />
        <div className="row">
          <button type="button" className="prominent" onClick={() => setRan((r) => !r)}>
            {ran ? 'Show Before' : 'Run the Command'}
          </button>
        </div>
        <p className="step-text" aria-live="polite">
          {ran ? scenario.effect : 'Run the command to see what changes.'}
        </p>
        {scenario.danger && <p className="outcome c-red">{scenario.danger}</p>}
      </div>

      <CodeBlock label="Terminal" code={scenario.command} />
    </div>
  );
}
