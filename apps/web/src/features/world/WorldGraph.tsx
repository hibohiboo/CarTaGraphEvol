import { useLayoutEffect, useMemo, useRef } from 'react';
import { between, layoutOf, tipsOf, wordsOf, type Spot } from '@cartagraph/core/world/layout.ts';
import { WORLD_KINDS, type World } from '@cartagraph/core/world/world.ts';

const pct = (v: number): string => `${String(v * 100)}%`;
const placeOf = ({ x, y }: Spot) => ({ left: pct(x), top: pct(y) });
const lineOf = (a: Spot, b: Spot) => ({ x1: pct(a.x), y1: pct(a.y), x2: pct(b.x), y2: pct(b.y) });
const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** 重なって出せないことばは、そのカードを選ぶと出す（#236） */
export function WorldGraph({
  world,
  center,
  onPick,
}: {
  world: World;
  center: string;
  onPick: (id: string) => void;
}) {
  const layout = useMemo(() => layoutOf(world), [world]);
  const words = useMemo(() => wordsOf(world, layout, center), [world, layout, center]);
  const tips = useMemo(() => tipsOf(world, layout, words), [world, layout, words]);
  const { spots, height } = layout;
  const graph = useRef<HTMLDivElement>(null);
  // カードを選んだまま図へ移ってきたら、そのカードが見える所から始める
  useLayoutEffect(() => {
    graph.current?.querySelector("[aria-pressed='true']")?.scrollIntoView({ block: 'center' });
  }, []);
  const lines = world.links.flatMap((link, i) => {
    const [a, b] = [spots.get(link.from), spots.get(link.to)];
    const off = link.from !== center && link.to !== center;
    const key = `${String(i)}:${link.from}:${link.to}:${link.text}`;
    const word = words[i];
    const tip = tips[i] ?? 0.72;
    // 向きの矢印は、線の途中の、カードにもことばにも隠れないところに置く
    const arrow = a && b ? lineOf(between(a, b, tip - 0.12), between(a, b, tip)) : undefined;
    return a && b
      ? [{ key, link, a, b, word, arrow, name: classes(link.seed && 'seed', off && 'dim') }]
      : [];
  });
  return (
    <>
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
          {lines.map(({ key, link, a, b, arrow, name }) => (
            <g key={key} className={name}>
              <line {...lineOf(a, b)} />
              {link.mutual ? null : <line {...arrow} markerEnd="url(#world-arrow)" />}
            </g>
          ))}
        </svg>
        {lines.map(({ key, link, a, b, word, name }) =>
          word ? (
            <span
              key={key}
              className={classes('world-link', name)}
              style={{
                ...placeOf(between(a, b, word.t)),
                transform: `translate(${pct(word.side - 0.5)}, -50%)`,
              }}
            >
              {link.text}
            </span>
          ) : null,
        )}
        {world.cards.map((c) => (
          <button
            key={c.id}
            type="button"
            className={classes('world-node', c.kind, c.seed && 'seed')}
            style={placeOf(spots.get(c.id) ?? { x: 0.5, y: 0.5 })}
            aria-pressed={c.id === center}
            onClick={() => {
              onPick(c.id);
            }}
          >
            <small>{WORLD_KINDS[c.kind]}</small>
            <span className="world-name">{c.name}</span>
          </button>
        ))}
      </div>
      <p className="world-key">
        {lines.length === 0 ? 'つながりは、まだ無い' : '点線は「未定」のつながり'}
        {words.includes(undefined)
          ? '。ことばの無い線は、カードを選んで「くわしく」で読める'
          : null}
      </p>
    </>
  );
}
