import { pathTo, type World, type WorldCard } from '@cartagraph/core/world/world.ts';

export function WorldPath({
  card,
  world,
  onPick,
}: {
  card: WorldCard;
  world: World;
  onPick: (id: string) => void;
}) {
  const path = pathTo(world, card.id);
  if (path.length === 0) return null;
  return (
    <nav className="world-path" aria-label="どこの中にあるか">
      {path.map((c) => (
        <span key={c.id}>
          <button
            type="button"
            onClick={() => {
              onPick(c.id);
            }}
          >
            {c.name}
          </button>
          ›
        </span>
      ))}
    </nav>
  );
}
