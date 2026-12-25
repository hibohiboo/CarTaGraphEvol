import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { tagsOf, type World as WorldData } from '@cartagraph/core/world/world.ts';
import { WorldDetail } from './WorldDetail.tsx';
import { WorldGraph } from './WorldGraph.tsx';
import './world.css';

/**
 * 世界の札（#221）：話をまたいで使う場所と人を、つながりの図で見せる。次の話を考える人のためのもので、GM モードのときだけ出す。
 * 札を押すと、その札のことが下に出る。タグを選ぶと、同じタグの札が目立つ。もう一度押すと、やめる
 */
export function World({ world, scenarios }: { world: WorldData; scenarios: Scenario[] }) {
  // 目立たせるのは、札かタグのどちらか1つ
  const [focus, setFocus] = useState<{ card?: string; tag?: string }>({});
  const { card: picked, tag } = focus;
  const card = world.cards.find((c) => c.id === picked);
  const pick = (id: string) => {
    setFocus(id === picked ? {} : { card: id });
  };
  return (
    <section className="world">
      <h1>世界の札</h1>
      <div className="world-tags">
        {tagsOf(world).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === tag}
            onClick={() => {
              setFocus(t === tag ? {} : { tag: t });
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <WorldGraph world={world} picked={picked} tag={tag} onPick={pick} />
      <p className="world-key">点線は、まだ決めていない「種」</p>
      {card ? (
        <WorldDetail key={card.id} card={card} world={world} scenarios={scenarios} onPick={pick} />
      ) : null}
    </section>
  );
}
