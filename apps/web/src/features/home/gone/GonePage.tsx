import { faceArtOf } from '../../../components/face/faces.ts';
import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { epithetOf } from '@cartagraph/core/scenario/natures.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { EndCard, Gone } from '@cartagraph/schema/game/memory.ts';
import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import { dayOf } from '../../../lib/day.ts';
import { Past } from '../memory/Past.tsx';

export function GonePage({
  book,
  scenarios,
  gone,
  clears,
}: {
  book: CharacterBook;
  scenarios: Scenario[];
  gone: Gone[];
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
          art: faceArtOf(x.character),
        }))}
        at={at}
        onPick={setAt}
      />
      <p className="lead">
        {dayOf(g.at)}　{g.title}「{g.end}」
      </p>
      <License
        key={ch.id ?? at}
        book={book}
        character={ch}
        epithet={epithetOf(scenarios, ch.keepsakes)}
      >
        <Past who={ch} clears={clears} />
      </License>
    </>
  );
}
