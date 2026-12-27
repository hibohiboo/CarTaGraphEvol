import { useState } from 'react';
import type { Card, CharacterBook, Face, Finds } from '@cartagraph/core/card/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../components/license/License.tsx';
import { LicenseSwitch } from '../../components/license/LicenseSwitch.tsx';
import { Pick } from '../../components/pick/Pick.tsx';
import { Past } from './memory/Past.tsx';
import { roleOf, type Roster } from '../../lib/roster.ts';

/** 見つけたカードのうち、picked を冒険者デッキに加える（#220）。冒険の記憶に書き終えるまで待つ */
export type Decide = (who: string, finds: Finds, picked: Card[]) => Promise<void>;

/**
 * 冒険者証のページ（#195）：1人ずつ見せ、ほかの人は顔のカードで切り替える。パーティーの並びのあとに、控えを並べる。
 * 結末で決めなかったカードがあれば、上で選べる（#220）。いちばん下に、終えた依頼の結末カード（#211）と冒険の記憶（#205）を置く。顔（#193）を変えるのと、名簿から外すのは、ここで行う
 */
export function LicensePage({
  book,
  roster,
  clears,
  who,
  onWho,
  onFace,
  onDecide,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  /** 終えた依頼の結末カード（#211）。だれの分も入っている */
  clears: EndCard[];
  /** 名簿の何番目の冒険者証か */
  who: number;
  onWho: (i: number) => void;
  /** 名簿の i 番目の顔を変える */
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
  const ch = roster.list[who];
  if (!ch) return null;
  return (
    <>
      <LicenseSwitch
        people={people}
        at={order.indexOf(who)}
        onPick={(at) => {
          onWho(order[at] ?? who);
        }}
      />
      {/* 人を替えたら、開いた「顔を変える」などは閉じ、冒険の記憶も読み直す。名簿から外すと位置がずれるので、番号で見分ける */}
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
        key={ch.id ?? who}
        book={book}
        character={ch}
        onFace={(f) => {
          onFace(who, f);
        }}
      >
        <Past key={noted} who={ch} clears={clears} />
      </License>
      <button
        type="button"
        className="secondary license-remove"
        onClick={() => {
          onRemove(who);
        }}
      >
        {ch.name}を名簿から外す
      </button>
    </>
  );
}
