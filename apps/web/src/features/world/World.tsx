import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { newWorldCard, withCard } from '@cartagraph/core/world/edit.ts';
import { tagsOf, type PoolFilter, type World as WorldData } from '@cartagraph/core/world/world.ts';
import { newId } from '../../lib/id.ts';
import { Chips } from './Chips.tsx';
import { loadWorldDraft, saveWorldDraft } from './world-draft.ts';
import { WorldChanges } from './edit/WorldChanges.tsx';
import { WorldAbout, type Focus } from './WorldAbout.tsx';
import { WorldGraph } from './WorldGraph.tsx';
import { WorldPool } from './WorldPool.tsx';
import './world.css';

/** 見え方（#228）。どちらも同じ札を見ていて、選んだ札はそのまま引き継ぐ */
const VIEWS = [
  { id: 'pool', name: 'カード' },
  { id: 'graph', name: 'つながり' },
] as const;

/**
 * 世界の札（#221）：話をまたいで使う場所と人を、カードプールか、つながりの図で見せる。次の話を考える人のためのもので、GM モードのときだけ出す。
 * 札を押すと、その札のことが出て、そこで直せる（#225）。カードプールでは窓を重ね、図では、強調と見比べられるように下に出す。
 * 直したものは、PR にするまで、この端末のブラウザに残す
 */
export function World({ world: released, scenarios }: { world: WorldData; scenarios: Scenario[] }) {
  const [world, setWorld] = useState(() => loadWorldDraft(released));
  // at は、カードの並びを離れたときの位置。戻ったら、そこから見られるようにする
  const [{ view, at }, setView] = useState<{ view: (typeof VIEWS)[number]['id']; at: number }>({
    view: 'pool',
    at: 0,
  });
  const show = (next: typeof view) => {
    setView({ view: next, at: view === 'pool' ? window.scrollY : at });
  };
  const [filter, setFilter] = useState<PoolFilter>({});
  const [focus, setFocus] = useState<Focus>({});
  const { card: picked, tag, edit } = focus;
  const card = world.cards.find((c) => c.id === picked);
  const pick = (id: string) => {
    setFocus(id === picked ? {} : { card: id });
  };
  const change = (next: WorldData) => {
    setWorld(next);
    saveWorldDraft(released, next);
  };
  return (
    <section className="world">
      <h1>世界の札</h1>
      <div className="world-views">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={v.id === view}
            onClick={() => {
              if (v.id === view) return;
              show(v.id);
              // 図で選んでいた札の窓が、カードの並びをふさがないように外す。直している途中なら続ける
              if (!edit) setFocus({});
            }}
          >
            {v.name}
          </button>
        ))}
      </div>
      {view === 'pool' ? (
        <WorldPool
          world={world}
          scenarios={scenarios}
          filter={filter}
          picked={picked}
          startAt={at}
          onFilter={(next) => {
            setFilter(next);
            setFocus({});
          }}
          onPick={pick}
        />
      ) : (
        <>
          <Chips
            label="タグ"
            items={tagsOf(world).map((t) => ({ id: t, name: t }))}
            chosen={tag ? [tag] : []}
            onChange={(t, on) => {
              setFocus(on ? { tag: t } : {});
            }}
          />
          <WorldGraph world={world} picked={picked} tag={tag} onPick={pick} />
          <p className="world-key">点線は、まだ決めていない「種」</p>
        </>
      )}
      {card ? (
        <WorldAbout
          card={card}
          world={world}
          scenarios={scenarios}
          inPool={view === 'pool'}
          focus={focus}
          onFocus={setFocus}
          onChange={change}
          onGraph={() => {
            show('graph');
            setFocus({ card: card.id, arrived: true });
          }}
        />
      ) : null}
      {edit ? null : (
        <button
          type="button"
          className="secondary world-add"
          onClick={() => {
            const made = newWorldCard(newId());
            change(withCard(world, made));
            // 絞り込んだままだと、足した札が隠れる
            setFilter({});
            setFocus({ card: made.id, edit: true });
          }}
        >
          札を足す
        </button>
      )}
      <WorldChanges
        released={released}
        world={world}
        scenarios={scenarios}
        onDiscard={() => {
          change(released);
          setFocus({});
        }}
      />
    </section>
  );
}
