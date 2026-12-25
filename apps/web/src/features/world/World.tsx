import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { checkWorld } from '@cartagraph/core/world/check.ts';
import {
  isWorldChanged,
  newWorldCard,
  withCard,
  worldChangesOf,
} from '@cartagraph/core/world/edit.ts';
import { tagsOf, type PoolFilter, type World as WorldData } from '@cartagraph/core/world/world.ts';
import { PrBar } from '../../components/form/PrBar.tsx';
import { openWorldPr } from '../../lib/github.ts';
import { newId } from '../../lib/id.ts';
import { Chips } from './Chips.tsx';
import { loadWorldDraft, saveWorldDraft } from './world-draft.ts';
import { WorldDetail } from './WorldDetail.tsx';
import { WorldForm } from './WorldForm.tsx';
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
 * 札を押すと、その札のことが下に出て、そこで直せる（#225）。もう一度押すと、やめる。
 * 直したものは、PR にするまで、この端末のブラウザに残す
 */
export function World({ world: released, scenarios }: { world: WorldData; scenarios: Scenario[] }) {
  const [world, setWorld] = useState(() => loadWorldDraft(released));
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('pool');
  const [filter, setFilter] = useState<PoolFilter>({});
  // 目立たせるのは、札かタグのどちらか1つ。edit なら、札を直すフォームを出す
  const [focus, setFocus] = useState<{ card?: string; tag?: string; edit?: boolean }>({});
  const { card: picked, tag, edit } = focus;
  const card = world.cards.find((c) => c.id === picked);
  const pick = (id: string) => {
    setFocus(id === picked ? {} : { card: id });
  };
  const change = (next: WorldData) => {
    setWorld(next);
    saveWorldDraft(released, next);
  };
  const changes = worldChangesOf(released, world);
  const changed = isWorldChanged(changes);
  // 同じ文が並ぶことがある（ことばを書く前のつながりなど）
  const lines = [
    ...changes.cards,
    ...changes.removed.map((name) => `${name}（消した）`),
    ...changes.links,
  ];
  const problems = checkWorld(world, scenarios);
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
              setView(v.id);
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
            value={tag}
            onChange={(t) => {
              setFocus({ tag: t });
            }}
          />
          <WorldGraph world={world} picked={picked} tag={tag} onPick={pick} />
          <p className="world-key">点線は、まだ決めていない「種」</p>
        </>
      )}
      {card && edit ? (
        <WorldForm
          key={card.id}
          card={card}
          world={world}
          scenarios={scenarios}
          onChange={change}
          onRemove={(next) => {
            change(next);
            setFocus({});
          }}
          onClose={() => {
            setFocus({ card: card.id });
          }}
        />
      ) : null}
      {card && !edit ? (
        <WorldDetail
          key={card.id}
          card={card}
          world={world}
          scenarios={scenarios}
          onPick={pick}
          onEdit={() => {
            setFocus({ card: card.id, edit: true });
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
      {changed ? (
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
            changed={changed}
            content={world}
            blocked={problems.length}
            open={(token) => openWorldPr(released, world, token)}
          />
          <button
            type="button"
            className="secondary"
            onClick={() => {
              if (window.confirm('直したところを、すべて元に戻しますか？')) {
                change(released);
                setFocus({});
              }
            }}
          >
            直しを捨てる
          </button>
        </div>
      ) : null}
    </section>
  );
}
