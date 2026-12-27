import { PHASES } from '@cartagraph/core/board/phase.ts';
import { BOARD, boardOf, type Point } from '@cartagraph/core/board/board.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import { SceneCard } from '../../../components/scene/SceneCard.tsx';
import './board.css';

const rem = (n: number) => `${String(n)}rem`;
/** 矢印の先がカードに隠れないように、線の端をカードから少し離す */
const TIP = 0.12;
const pathOf = (points: Point[]) =>
  points
    .map(({ x, y }, i, all) => {
      const end = i === 0 ? TIP : i === all.length - 1 ? -TIP : 0;
      return `${i === 0 ? 'M' : 'L'}${String(x)} ${String(y + end)}`;
    })
    .join(' ');

/** シナリオ編集のボード（#237）：シーンカードを話の順に並べ、行き先を線で結ぶ。カードを押すと、そのシーンを直す */
export function SceneBoard({
  scenario,
  world,
  changed,
  onPick,
}: {
  scenario: Scenario;
  world: World;
  /** 直したシーンの id */
  changed: string[];
  onPick: (id: string) => void;
}) {
  const { height, bands, cards, lines } = boardOf(scenario);
  return (
    <div className="scene-board" style={{ width: rem(BOARD.width), height: rem(height) }}>
      {bands.map(({ phase, y, h }) => (
        <div
          key={phase}
          className={`scene-phase ${phase}`}
          style={{ top: rem(y), height: rem(h) }}
        />
      ))}
      <svg viewBox={`0 0 ${String(BOARD.width)} ${String(height)}`} aria-hidden>
        <defs>
          <marker
            id="scene-arrow"
            viewBox="0 0 8 8"
            refX="8"
            refY="4"
            markerWidth="8"
            markerHeight="8"
            orient="auto-start-reverse"
          >
            <path d="M0 0L8 4L0 8z" />
          </marker>
        </defs>
        {lines.map((l) => (
          <path
            key={`${l.from}>${l.to}`}
            d={pathOf(l.points)}
            markerStart={l.both ? 'url(#scene-arrow)' : undefined}
            markerEnd="url(#scene-arrow)"
          />
        ))}
      </svg>
      {bands.map(({ phase, y }) => (
        <h2 key={phase} className={phase} style={{ top: rem(y) }}>
          {PHASES[phase]}
        </h2>
      ))}
      {cards.map(({ id, x, y }) => {
        const beat = scenario.beats[id];
        return beat ? (
          <div key={id} className="scene-place" style={{ left: rem(x), top: rem(y) }}>
            <SceneCard
              id={`${scenario.id}/${id}`}
              beat={beat}
              cast={world.cards.filter((c) => beat.world?.includes(c.id))}
              changed={changed.includes(id)}
              onPick={() => {
                onPick(id);
              }}
            />
          </div>
        ) : null;
      })}
    </div>
  );
}
