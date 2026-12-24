import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Gone } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import { dayOf } from '../../../lib/day.ts';
import { Memories } from '../memory/Memories.tsx';

/** 旅の終わり（#209）：亡くなった冒険者の、最後のときの冒険者証と、冒険の記憶。1人ずつ見る */
export function GonePage({ book, gone }: { book: CharacterBook; gone: Gone[] }) {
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
        {ch.id ? <Memories who={ch.id} /> : null}
      </License>
    </>
  );
}
