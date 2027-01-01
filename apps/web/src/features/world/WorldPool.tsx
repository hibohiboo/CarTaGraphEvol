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
import { Chips } from './Chips.tsx';
import { WorldTile } from './WorldTile.tsx';

const KINDS = WORLD_KIND_IDS.map((id) => ({ id, name: WORLD_KINDS[id] }));

export function WorldPool({
  world,
  scenarios,
  stories,
  filter,
  picked,
  startAt,
  onFilter,
  onPick,
}: {
  world: World;
  scenarios: Scenario[];
  /** 選べるシナリオ */
  stories: Scenario[];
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
        {storiesOf(world, stories).map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
        <option value={UNUSED}>まだどのシナリオにも登場しない</option>
      </select>
      <p className="world-key">{pool.length}枚</p>
      <div className="world-pool">
        {pool.map(({ card, beats }) => (
          <WorldTile
            key={card.id}
            card={card}
            note={(beats.length > 0 ? beats : card.tags).join('・')}
            chosen={card.id === picked}
            onPick={() => {
              onPick(card.id);
            }}
          />
        ))}
      </div>
    </>
  );
}
