import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { EndCard, Gone } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import { dayOf } from '../../../lib/day.ts';
import { Past } from '../memory/Past.tsx';

/** 旅の終わり（#209）：亡くなった冒険者の、最後のときの冒険者証と、終えた依頼（#211）・冒険の記憶。1人ずつ見る */
export function GonePage({
  book,
  gone,
  clears,
}: {
  book: CharacterBook;
  gone: Gone[];
  /** 終えた依頼の結末カード（#211） */
  clears: EndCard[];
}) {
  const [at, setAt] = useState(0);
  const g = gone[at];
  if (!g) return <p className="lead">まだ、だれもいない。</p>;
  const { character: ch } = g;
  return (
    <>
      <LicenseSwitch
        people={gone.map((x) => ({
          top: dayOf(x.at),
          name: x.character.name,
          face: x.character.face,
        }))}
        at={at}
        onPick={setAt}
      />
      <p className="lead">
        {dayOf(g.at)}　{g.title}「{g.end}」
      </p>
      <License key={ch.id ?? at} book={book} character={ch}>
        <Past who={ch.id} clears={clears} />
      </License>
    </>
  );
}
