/**
 * Watch which Dockerfile layers rebuild after a change, with a naive and a cache-friendly Dockerfile.
 */
import { useState } from 'react';
import { SegmentedControl, type SegmentOption } from '../../components/ui';
import { NAIVE, ORDERED, buildSeconds, rebuilt, type Change } from './layers';

type Order = 'naive' | 'ordered';

const ORDER_OPTIONS: readonly SegmentOption<Order>[] = [
  { value: 'naive', label: 'COPY . . First' },
  { value: 'ordered', label: 'Lockfile First' },
];

const CHANGES: readonly { change: Change; label: string }[] = [
  { change: 'code', label: 'Edit a Source File' },
  { change: 'dependency', label: 'Add a Dependency' },
  { change: 'base', label: 'Update the Base Image' },
];

export function LayerCache() {
  const [order, setOrder] = useState<Order>('naive');
  const [change, setChange] = useState<Change>('code');
  const layers = order === 'naive' ? NAIVE : ORDERED;
  const flags = rebuilt(layers, change);
  const seconds = buildSeconds(layers, change);

  return (
    <div className="card layer-cache">
      <SegmentedControl label="Dockerfile order" options={ORDER_OPTIONS} value={order} onChange={setOrder} />
      <div className="row">
        {CHANGES.map((c) => (
          <button type="button" key={c.change} className="small" aria-pressed={change === c.change} onClick={() => setChange(c.change)}>
            {c.label}
          </button>
        ))}
      </div>

      <ol className="layer-stack" key={`${order}-${change}`}>
        {layers.map((layer, i) => (
          <li key={layer.instruction} className={flags[i] ? 'c-orange rebuilt' : 'c-green cached'} style={{ animationDelay: `${i * 90}ms` }}>
            <code>{layer.instruction}</code>
            <span>{flags[i] ? `rebuild${layer.seconds ? ` · ${layer.seconds} s` : ''}` : 'cached'}</span>
          </li>
        ))}
      </ol>

      <p className={`outcome ${seconds > 30 ? 'c-red' : 'c-green'}`} aria-live="polite">
        Build takes about {seconds} s
        {order === 'naive' && change === 'code' ? ': every code change reinstalls all dependencies.' : '.'}
      </p>
    </div>
  );
}
