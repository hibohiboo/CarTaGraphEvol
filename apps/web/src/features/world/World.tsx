import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { newWorldCard, withCard } from '@cartagraph/core/world/edit.ts';
import {
  aroundOf,
  linksOf,
  type PoolFilter,
  type World as WorldData,
} from '@cartagraph/core/world/world.ts';
import { newId } from '../../lib/id.ts';
import { loadWorldDraft, saveWorldDraft } from './world-draft.ts';
import { WorldChanges } from './edit/WorldChanges.tsx';
import { WorldAbout, type Focus } from './WorldAbout.tsx';
import { WorldGraph } from './WorldGraph.tsx';
import { WorldPool } from './WorldPool.tsx';
import './world.css';

const VIEWS = [
  { id: 'pool', name: 'カード' },
  { id: 'graph', name: 'つながり' },
] as const;

/** 直したものは、PR にするまで、この端末のブラウザに残す */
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
  const [lastSeen, setLastSeen] = useState<string>();
  const { card: picked } = focus;
  const card = world.cards.find((c) => c.id === picked);
  const center =
    world.cards.find((c) => c.id === lastSeen) ??
    world.cards.find((c) => linksOf(world, c.id).length > 0);
  const look = (next: Focus) => {
    setFocus(next);
    if (next.card !== undefined) setLastSeen(next.card);
  };
  const pick = (id: string) => {
    look(id === picked ? {} : { card: id });
  };
  const change = (next: WorldData) => {
    setWorld(next);
    saveWorldDraft(released, next);
  };
  return (
    <section className="world">
      <h1>世界観カード</h1>
      <div className="world-views">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={v.id === view}
            onClick={() => {
              if (v.id === view) return;
              show(v.id);
              // 図で選んでいたカードの窓が、カードの並びをふさがないように外す
              setFocus({});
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
      ) : center ? (
        <>
          <select
            className="world-story"
            aria-label="まん中に出すカード"
            value={center.id}
            onChange={(e) => {
              setFocus({});
              setLastSeen(e.target.value);
            }}
          >
            {world.cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <WorldGraph world={aroundOf(world, center.id)} center={center.id} onPick={pick} />
        </>
      ) : null}
      {card ? (
        <WorldAbout
          card={card}
          world={world}
          scenarios={scenarios}
          inPool={view === 'pool'}
          focus={focus}
          onFocus={look}
          onChange={change}
          onGraph={() => {
            show('graph');
            look({ card: card.id });
          }}
        />
      ) : null}
      <button
        type="button"
        className="secondary world-add"
        onClick={() => {
          const made = newWorldCard(newId());
          change(withCard(world, made));
          // 絞り込んだままだと、足したカードが隠れる
          setFilter({});
          look({ card: made.id, edit: true });
        }}
      >
        カードを足す
      </button>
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
