import { insideOf, type World, type WorldCard } from '@cartagraph/core/world/world.ts';

export function WorldInside({
  card,
  world,
  onPick,
}: {
  card: WorldCard;
  world: World;
  onPick: (id: string) => void;
}) {
  const inside = insideOf(world, card.id);
  if (inside.length === 0) return null;
  return (
    <>
      <p className="lbl">中にあるもの</p>
      <div className="world-inside">
        {inside.map((c) => (
          <button
            key={c.id}
            type="button"
            className="secondary"
            onClick={() => {
              onPick(c.id);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>
    </>
  );
}
