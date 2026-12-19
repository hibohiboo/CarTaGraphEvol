import { License } from '../../../components/license/License.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import { pcKey, turnOf } from '@cartagraph/core/game/battle.ts';
import { EQUIP_COUNT } from '@cartagraph/core/game/gear.ts';
import { membersOf } from '@cartagraph/core/game/members.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../trail/Trail.tsx';

/**
 * 遊んでいる途中に開く冒険者証（#74）。出会った仲間・持ち物と、いまの HP・MP（#100）、ここまでの足跡（#106）も見せる。
 * 装備はここで付け外しする（#111）
 */
export function PlayLicense({
  book,
  character,
  play,
  trail,
  onEquip,
}: {
  book: CharacterBook;
  character: Character;
  play: Play;
  trail: TrailScene[];
  /** 装備を付け外しする（#111） */
  onEquip: (id: string, on: boolean) => void;
}) {
  // 戦闘の中では、リーダーの手番にだけ、カウントを払って付け替えられる（#111・#147）
  const b = play.battle;
  const note = b ? `戦闘中は、付け外しに${String(EQUIP_COUNT)}カウント払う` : undefined;
  const locked = b !== undefined && turnOf(b)?.key !== pcKey(0);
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
        gear={{
          items: play.gear,
          control: { onToggle: onEquip, locked, ...(note ? { note } : {}) },
        }}
      />
      {/* パーティーのほかの冒険者（#147）。装備の付け外しは、いまはリーダーだけ */}
      {membersOf(play)
        .slice(1)
        .map((m, i) => (
          <License
            // 名前は同じでもよいので、並びの位置も添えて見分ける
            key={`${String(i)}-${m.character.name}`}
            book={book}
            character={m.character}
            now={{ hp: m.hp, mp: m.mp }}
            gear={{ items: m.gear }}
          />
        ))}
      <h3 className="lbl">足跡</h3>
      <Trail trail={trail} />
    </div>
  );
}
