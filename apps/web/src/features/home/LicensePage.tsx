import { useState } from 'react';
import type { Card, CharacterBook, Face, Finds } from '@cartagraph/core/card/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../components/license/License.tsx';
import { LicenseSwitch } from '../../components/license/LicenseSwitch.tsx';
import { Pick } from '../../components/pick/Pick.tsx';
import { Past } from './memory/Past.tsx';
import { roleOf, type Roster } from '../../lib/roster.ts';

/** 冒険の記憶に書き終えるまで待つ */
export type Decide = (who: string, finds: Finds, picked: Card[]) => Promise<void>;

export function LicensePage({
  book,
  roster,
  clears,
  rosterIndex,
  onWho,
  onFace,
  onDecide,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  /** だれの分も入っている */
  clears: EndCard[];
  rosterIndex: number;
  onWho: (i: number) => void;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  onRemove: (i: number) => void;
}) {
  // 冒険の記憶に書き足すたびに、読み直す
  const [noted, setNoted] = useState(0);
  const rest = roster.list.map((_, i) => i).filter((i) => !roster.party.includes(i));
  const order = [...roster.party, ...rest];
  const people = order.flatMap((i) => {
    const ch = roster.list[i];
    return ch ? [{ top: roleOf(roster, i), name: ch.name, face: ch.face }] : [];
  });
  const ch = roster.list[rosterIndex];
  if (!ch) return null;
  return (
    <>
      <LicenseSwitch
        people={people}
        at={order.indexOf(rosterIndex)}
        onPick={(at) => {
          onWho(order[at] ?? rosterIndex);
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
      <License
        key={ch.id ?? rosterIndex}
        book={book}
        character={ch}
        onFace={(f) => {
          onFace(rosterIndex, f);
        }}
      >
        <Past key={noted} who={ch} clears={clears} />
      </License>
      <button
        type="button"
        className="secondary license-remove"
        onClick={() => {
          onRemove(rosterIndex);
        }}
      >
        {ch.name}を名簿から外す
      </button>
    </>
  );
}
