import { insideOf, pathTo, type World, type WorldCard } from '@cartagraph/core/world/world.ts';
import { WorldTile } from './WorldTile.tsx';

/** here が無ければ、世界全体 */
export function WorldWalk({
  world,
  here,
  picked,
  onGo,
  onPick,
}: {
  world: World;
  here: WorldCard | undefined;
  picked: string | undefined;
  onGo: (id: string | undefined) => void;
  onPick: (id: string) => void;
}) {
  const outer = here ? [undefined, ...pathTo(world, here.id)] : [];
  return (
    <>
      <nav className="world-path" aria-label="いまいる所">
        {outer.map((c) => (
          <span key={c?.id ?? ''}>
            <button
              type="button"
              onClick={() => {
                onGo(c?.id);
              }}
            >
              {c?.name ?? WHOLE}
            </button>
            ›
          </span>
        ))}
      </nav>
      <h2>{here?.name ?? WHOLE}</h2>
      {here ? (
        <div className="world-here">
          <p>{here.text}</p>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              onPick(here.id);
            }}
          >
            くわしく
          </button>
        </div>
      ) : null}
      <div className="world-pool">
        {insideOf(world, here?.id).map((card) => {
          const count = insideOf(world, card.id).length;
          return (
            <WorldTile
              key={card.id}
              card={card}
              note={count > 0 ? `中に${String(count)}枚 ›` : ''}
              chosen={card.id === picked}
              onPick={() => {
                if (count > 0) onGo(card.id);
                else onPick(card.id);
              }}
            />
          );
        })}
      </div>
    </>
  );
}
const WHOLE = '世界全体';
