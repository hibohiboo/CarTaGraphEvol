import { useLayoutEffect, useMemo, useRef } from 'react';
import { between, layoutOf, type Spot } from '@cartagraph/core/world/layout.ts';
import { linksOf, WORLD_KINDS, type World, type WorldCard } from '@cartagraph/core/world/world.ts';

const pct = (v: number): string => `${String(v * 100)}%`;
const placeOf = ({ x, y }: Spot) => ({ left: pct(x), top: pct(y) });
const lineOf = (a: Spot, b: Spot) => ({ x1: pct(a.x), y1: pct(a.y), x2: pct(b.x), y2: pct(b.y) });
/** 向きの矢印。札にもことばにも隠れないように、線の途中の、ことばの無いほうに置く */
const arrowOf = (a: Spot, b: Spot, word: number) =>
  word > 0.5
    ? lineOf(between(a, b, 0.3), between(a, b, 0.42))
    : lineOf(between(a, b, 0.6), between(a, b, 0.72));
const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** つながりの図：札を点に、つながりを線にして、短いことばを添える。選んだ札があれば、つながっていないものを薄くする */
export function WorldGraph({
  world,
  picked,
  tag,
  onPick,
}: {
  world: World;
  picked: string | undefined;
  tag: string | undefined;
  onPick: (id: string) => void;
}) {
  const { spots, height, words } = useMemo(() => layoutOf(world), [world]);
  const graph = useRef<HTMLDivElement>(null);
  // 札を選んだまま図へ移ってきたら、その札が見える所から始める
  useLayoutEffect(() => {
    graph.current?.querySelector("[aria-pressed='true']")?.scrollIntoView({ block: 'center' });
  }, []);
  const near = new Set(picked ? linksOf(world, picked).map((l) => l.other.id) : []);
  const dim = (c: WorldCard) =>
    (picked !== undefined && c.id !== picked && !near.has(c.id)) ||
    (tag !== undefined && !c.tags.includes(tag));
  const lines = world.links.flatMap((link, i) => {
    const [a, b] = [spots.get(link.from), spots.get(link.to)];
    const off = picked !== undefined && link.from !== picked && link.to !== picked;
    const key = `${String(i)}:${link.from}:${link.to}:${link.text}`;
    const word = words[i] ?? 0.5;
    return a && b
      ? [{ key, link, a, b, word, name: classes(link.seed && 'seed', off && 'dim') }]
      : [];
  });
  return (
    <div ref={graph} className="world-graph" style={{ height: `${String(height)}rem` }}>
      <svg aria-hidden="true">
        <defs>
          <marker
            id="world-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="8"
            markerHeight="8"
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8 z" />
          </marker>
        </defs>
        {lines.map(({ key, link, a, b, word, name }) => (
          <g key={key} className={name}>
            <line {...lineOf(a, b)} />
            {link.mutual ? null : <line {...arrowOf(a, b, word)} markerEnd="url(#world-arrow)" />}
          </g>
        ))}
      </svg>
      {lines.map(({ key, link, a, b, word, name }) => (
        <span
          key={key}
          className={classes('world-link', name)}
          style={placeOf(between(a, b, word))}
        >
          {link.text}
        </span>
      ))}
      {world.cards.map((c) => (
        <button
          key={c.id}
          type="button"
          className={classes('world-node', c.kind, c.seed && 'seed', dim(c) && 'dim')}
          style={placeOf(spots.get(c.id) ?? { x: 0.5, y: 0.5 })}
          aria-pressed={c.id === picked}
          onClick={() => {
            onPick(c.id);
          }}
        >
          <small>{WORLD_KINDS[c.kind]}</small>
          <span className="world-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}
