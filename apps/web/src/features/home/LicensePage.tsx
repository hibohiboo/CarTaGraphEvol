import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../components/license/License.tsx';
import { LicenseSwitch } from '../../components/license/LicenseSwitch.tsx';
import { Past } from './memory/Past.tsx';
import { roleOf, type Roster } from '../../lib/roster.ts';

/**
 * 冒険者証のページ（#195）：1人ずつ見せ、ほかの人は顔の札で切り替える。パーティーの並びのあとに、控えを並べる。
 * いちばん下に、終えた依頼の結末カード（#211）と冒険の記憶（#205）を置く。顔（#193）を変えるのと、名簿から外すのは、ここで行う
 */
export function LicensePage({
  book,
  roster,
  clears,
  who,
  onWho,
  onFace,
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
  onRemove: (i: number) => void;
}) {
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
      <License
        key={ch.id ?? who}
        book={book}
        character={ch}
        onFace={(f) => {
          onFace(who, f);
        }}
      >
        <Past who={ch.id} clears={clears} />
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
