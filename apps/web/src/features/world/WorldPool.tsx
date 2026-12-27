import { useLayoutEffect } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import {
  poolOf,
  storiesOf,
  tagsOf,
  UNUSED,
  WORLD_KIND_IDS,
  WORLD_KINDS,
  type PoolFilter,
  type World,
} from '@cartagraph/core/world/world.ts';
import { WorldArt } from '../../components/world/WorldArt.tsx';
import { Chips } from './Chips.tsx';
import '../../components/card/card.css';

const KINDS = WORLD_KIND_IDS.map((id) => ({ id, name: WORLD_KINDS[id] }));

/** カードプール（#228）：世界観カードを1枚ずつのカードで並べ、種類・シナリオ・タグで絞る。シナリオで絞ると、出るシーンも添える */
export function WorldPool({
  world,
  scenarios,
  filter,
  picked,
  startAt,
  onFilter,
  onPick,
}: {
  world: World;
  scenarios: Scenario[];
  filter: PoolFilter;
  picked: string | undefined;
  /** 出したときの、ページの位置 */
  startAt: number;
  onFilter: (filter: PoolFilter) => void;
  onPick: (id: string) => void;
}) {
  useLayoutEffect(() => {
    if (startAt > 0) window.scrollTo(0, startAt);
  }, [startAt]);
  const pool = poolOf(world, scenarios, filter);
  return (
    <>
      <Chips
        label="種類"
        items={KINDS}
        chosen={filter.kind ? [filter.kind] : []}
        onChange={(kind, on) => {
          onFilter({ ...filter, kind: on ? kind : undefined });
        }}
      />
      <Chips
        label="タグ"
        items={tagsOf(world).map((t) => ({ id: t, name: t }))}
        chosen={filter.tag ? [filter.tag] : []}
        onChange={(tag, on) => {
          onFilter({ ...filter, tag: on ? tag : undefined });
        }}
      />
      <select
        className="world-story"
        aria-label="シナリオ"
        value={filter.story ?? ''}
        onChange={(e) => {
          onFilter({ ...filter, story: e.target.value || undefined });
        }}
      >
        <option value="">すべてのシナリオ</option>
        {storiesOf(world, scenarios).map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
        <option value={UNUSED}>まだどの話にも出ていない</option>
      </select>
      <p className="world-key">{pool.length}枚</p>
      <div className="world-pool">
        {pool.map(({ card, beats }) => (
          <button
            key={card.id}
            type="button"
            className={`card ${card.kind}${card.seed ? ' seed' : ''}${card.id === picked ? ' chosen' : ''}`}
            aria-pressed={card.id === picked}
            onClick={() => {
              onPick(card.id);
            }}
          >
            <span className="card-top">
              {WORLD_KINDS[card.kind]}
              {card.seed ? <span className="world-seed">未定</span> : null}
            </span>
            <span className="card-name">{card.name}</span>
            <WorldArt card={card} />
            <span className="card-text">{card.text}</span>
            <span className="card-note">
              {beats.length > 0 ? beats.join('・') : card.tags.join('・')}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
