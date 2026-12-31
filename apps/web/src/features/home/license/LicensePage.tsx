import { useState } from 'react';
import type { Card, CharacterBook, Face, Finds } from '@cartagraph/core/card/types.ts';
import { epithetOf } from '@cartagraph/core/scenario/natures.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import { Pick } from '../../../components/pick/Pick.tsx';
import { NewSkill } from './NewSkill.tsx';
import { Natures } from '../memory/Natures.tsx';
import { Past } from '../memory/Past.tsx';
import type { Roster } from '@cartagraph/core/roster/roster.ts';

/** 冒険の記憶に書き終えるまで待つ */
export type Decide = (who: string, finds: Finds, picked: Card[]) => Promise<void>;

export function LicensePage({
  book,
  roster,
  clears,
  scenarios,
  rosterIndex,
  people = [],
  onWho,
  onFace,
  onDecide,
  onRemove,
  onPick,
  onSwap,
}: {
  book: CharacterBook;
  roster: Roster;
  /** だれの分も入っている */
  clears: EndCard[];
  scenarios: Scenario[];
  rosterIndex: number;
  /** 見る人を替えられるときだけ渡す。i は名簿の中の位置 */
  people?: { i: number; top: string }[];
  onWho?: (i: number) => void;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  /** 出来合いのパーティーでは渡さない */
  onRemove?: (i: number) => void;
  /** 技を選ぶ・入れ替える。育つパーティーだけ */
  onPick?: (i: number, id: string) => void;
  onSwap?: (i: number, id: string) => void;
}) {
  // 冒険の記憶に書き足すたびに、読み直す
  const [noted, setNoted] = useState(0);
  const ch = roster.list[rosterIndex];
  if (!ch) return null;
  return (
    <>
      <LicenseSwitch
        people={people.flatMap(({ i, top }) => {
          const p = roster.list[i];
          return p ? [{ top, name: p.name, art: faceArtOf(p) }] : [];
        })}
        at={people.findIndex((p) => p.i === rosterIndex)}
        onPick={(at) => {
          onWho?.(people[at]?.i ?? rosterIndex);
        }}
      />
      {/* 名簿から外すと位置がずれるので、番号で見分ける */}
      {(ch.finds ?? []).map((f) => (
        <section key={f.id} className="growth" aria-label="見つけたカード">
          <h2>{f.title}で見つけたもの</h2>
          <Pick
            name={ch.name}
            cards={f.cards}
            kept={undefined}
            onKeep={(picked) => {
              if (!ch.id) return;
              void onDecide(ch.id, f, picked).then(() => {
                setNoted((n) => n + 1);
              });
            }}
          />
        </section>
      ))}
      {onPick ? (
        <NewSkill
          book={book}
          who={ch}
          onPick={(id) => {
            onPick(rosterIndex, id);
          }}
        />
      ) : null}
      <License
        key={ch.id ?? rosterIndex}
        book={book}
        character={ch}
        epithet={epithetOf(scenarios, ch.keepsakes)}
        onToggle={
          onSwap &&
          ((id) => {
            onSwap(rosterIndex, id);
          })
        }
        onFace={(f) => {
          onFace(rosterIndex, f);
        }}
      >
        <Natures who={ch} scenarios={scenarios} />
        <Past key={noted} who={ch} clears={clears} />
      </License>
      {onRemove ? (
        <button
          type="button"
          className="secondary license-remove"
          onClick={() => {
            onRemove(rosterIndex);
          }}
        >
          {ch.name}を名簿から外す
        </button>
      ) : null}
    </>
  );
}
