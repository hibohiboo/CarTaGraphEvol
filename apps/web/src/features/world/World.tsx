import { useMemo, useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { scenariosOf, worldIn, type WorldCampaign } from '@cartagraph/core/world/campaign.ts';
import { newWorldCard, withCard } from '@cartagraph/core/world/edit.ts';
import {
  aroundOf,
  linksOf,
  startOf,
  type PoolFilter,
  type World as WorldData,
} from '@cartagraph/core/world/world.ts';
import { newId } from '../../lib/id.ts';
import { CampaignSwitch } from './campaign/CampaignSwitch.tsx';
import { loadWorldCampaign, saveWorldCampaign } from './campaign/campaign-store.ts';
import { loadWorldDraft, saveWorldDraft } from './world-draft.ts';
import { WorldChanges } from './edit/WorldChanges.tsx';
import { WorldAbout, type Focus } from './WorldAbout.tsx';
import { WorldGraph } from './WorldGraph.tsx';
import { WorldPool } from './WorldPool.tsx';
import { WorldWalk } from './WorldWalk.tsx';
import './world.css';

const VIEWS = [
  { id: 'walk', name: '場所' },
  { id: 'pool', name: 'カード' },
  { id: 'graph', name: 'つながり' },
] as const;

/** 直したものは、PR にするまで、この端末のブラウザに残す */
export function World({
  world: released,
  scenarios,
  campaigns,
}: {
  world: WorldData;
  scenarios: Scenario[];
  campaigns: WorldCampaign[];
}) {
  const [world, setWorld] = useState(() => loadWorldDraft(released));
  const [campaign, setCampaign] = useState(() => loadWorldCampaign(campaigns));
  const shown = useMemo(
    () => worldIn(world, scenarios, campaigns, campaign?.id),
    [world, scenarios, campaigns, campaign],
  );
  // at は、カードの並びを離れたときの位置。戻ったら、そこから見られるようにする
  const [{ view, at }, setView] = useState<{ view: (typeof VIEWS)[number]['id']; at: number }>({
    view: 'walk',
    at: 0,
  });
  const show = (next: typeof view) => {
    setView({ view: next, at: view === 'pool' ? window.scrollY : at });
  };
  const [place, setPlace] = useState(() => (campaign ? campaign.place : startOf(world)?.id));
  const here = world.cards.find((c) => c.id === place);
  const [filter, setFilter] = useState<PoolFilter>({});
  const [focus, setFocus] = useState<Focus>({});
  const [lastSeen, setLastSeen] = useState<string>();
  const { card: picked } = focus;
  const card = world.cards.find((c) => c.id === picked);
  const center =
    world.cards.find((c) => c.id === lastSeen) ??
    shown.cards.find((c) => c.id === campaign?.place && linksOf(shown, c.id).length > 0) ??
    shown.cards.find((c) => linksOf(shown, c.id).length > 0) ??
    shown.cards[0];
  const look = (next: Focus) => {
    setFocus(next);
    if (next.card !== undefined) setLastSeen(next.card);
  };
  const pick = (id: string) => {
    look(id === picked ? {} : { card: id });
  };
  const change = (next: WorldData) => {
    // いまいる所を消したら、中にあったカードと同じく、1つ外へ出る
    if (here && !next.cards.some((c) => c.id === here.id)) setPlace(here.in);
    setWorld(next);
    saveWorldDraft(released, next);
  };
  return (
    <section className="world">
      <h1>世界観カード</h1>
      <CampaignSwitch
        campaigns={campaigns}
        chosen={campaign}
        onChange={(next) => {
          setCampaign(next);
          saveWorldCampaign(next);
          setPlace(next ? next.place : startOf(world)?.id);
          // 前のキャンペーンの話で絞ったままだと、0枚になる
          setFilter({});
          setFocus({});
          setLastSeen(undefined);
          setView({ view, at: 0 });
        }}
      />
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
      {view === 'walk' ? (
        <WorldWalk
          world={shown}
          here={here}
          picked={picked}
          onGo={(id) => {
            setPlace(id);
            // 下のカードを押して入ったときに、中の途中から始まらないように
            window.scrollTo(0, 0);
          }}
          onPick={pick}
        />
      ) : view === 'pool' ? (
        <WorldPool
          world={shown}
          scenarios={scenarios}
          stories={scenariosOf(scenarios, campaign?.id)}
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
            {/* 図の線をたどって、ほかのキャンペーンのカードへ出ることがある */}
            {[...shown.cards, ...(shown.cards.includes(center) ? [] : [center])].map((c) => (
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
          campaigns={campaigns}
          inPool={view !== 'graph'}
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
          const home = view === 'walk' ? here?.id : undefined;
          // 入っている先から決まるときは、印を付けない。ほかの場所へ移したら、そこに合わせるため
          const made = newWorldCard(newId(), home, home === undefined ? campaign?.id : undefined);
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
        campaigns={campaigns}
        onDiscard={() => {
          change(released);
          setFocus({});
        }}
      />
    </section>
  );
}
