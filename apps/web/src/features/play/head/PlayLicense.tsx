import { License } from '../../../components/license/License.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../trail/Trail.tsx';

/** 遊んでいる途中に開く冒険者証（#74）。出会った仲間・持ち物と、いまの HP・MP（#100）、ここまでの足跡（#106）も見せる */
export function PlayLicense({
  book,
  character,
  play,
  trail,
}: {
  book: CharacterBook;
  character: Character;
  play: Play;
  trail: TrailScene[];
}) {
  return (
    <div className="license-panel">
      <License
        book={book}
        character={character}
        during={{
          met: metOf(play.scenario, play.held),
          items: play.held.filter((d) => d.group === '持ち物').map((d) => d.card),
        }}
        now={{ hp: play.hp, mp: play.mp }}
      />
      <h3 className="lbl">足跡</h3>
      <Trail trail={trail} />
    </div>
  );
}
