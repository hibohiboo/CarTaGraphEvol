import { License } from '../../../components/license/License.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import type { Play } from '@cartagraph/core/game/play.ts';

/** 遊んでいる途中に開く冒険者証（#74）。出会った仲間・持ち物と傷も見せる */
export function PlayLicense({
  book,
  character,
  play,
}: {
  book: CharacterBook;
  character: Character;
  play: Play;
}) {
  const limit = play.scenario.limit;
  return (
    <div className="license-panel">
      <License
        book={book}
        character={character}
        during={{
          met: metOf(play.scenario, play.held),
          items: play.held.filter((d) => d.group === '持ち物').map((d) => d.card),
        }}
        {...(limit ? { wounds: { hurt: play.hurt, limit: limit.hurt } } : {})}
      />
    </div>
  );
}
