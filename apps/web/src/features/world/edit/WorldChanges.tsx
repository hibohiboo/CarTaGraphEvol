import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { checkWorld } from '@cartagraph/core/world/check.ts';
import { isWorldChanged, worldChangesOf } from '@cartagraph/core/world/edit.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import { PrBar } from '../../../components/form/PrBar.tsx';
import { openWorldPr } from '../../../lib/github.ts';

/** 直したところの一覧と検査。ここで PR にするか、捨てる（#225）。直したところが無ければ、何も出さない */
export function WorldChanges({
  released,
  world,
  scenarios,
  onDiscard,
}: {
  /** 直す前の世界観カード */
  released: World;
  world: World;
  scenarios: Scenario[];
  onDiscard: () => void;
}) {
  const changes = worldChangesOf(released, world);
  if (!isWorldChanged(changes)) return null;
  // 同じ文が並ぶことがある（ことばを書く前のつながりなど）
  const lines = [
    ...changes.cards,
    ...changes.removed.map((name) => `${name}（消した）`),
    ...changes.links,
  ];
  const problems = checkWorld(world, scenarios);
  return (
    <div className="world-changes">
      <h2>直したところ</h2>
      <ul>
        {lines.map((line, i) => (
          <li key={`${String(i)}:${line}`}>{line}</li>
        ))}
      </ul>
      {problems.length > 0 ? (
        <ul className="problems">
          {problems.map((p, i) => (
            <li key={`${String(i)}:${p.message}`}>{p.message}</li>
          ))}
        </ul>
      ) : null}
      <PrBar
        label="直しを PR にする"
        changed
        content={world}
        blocked={problems.length}
        open={(token) => openWorldPr(released, world, token)}
      />
      <button
        type="button"
        className="secondary"
        onClick={() => {
          if (window.confirm('直したところを、すべて元に戻しますか？')) {
            onDiscard();
          }
        }}
      >
        直しを捨てる
      </button>
    </div>
  );
}
