import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import { pcKey, turnOf } from '@cartagraph/core/game/battle.ts';
import { EQUIP_COUNT } from '@cartagraph/core/game/gear.ts';
import { membersOf } from '@cartagraph/core/game/members.ts';
import type { Play } from '@cartagraph/core/game/play.ts';

export function PlayLicense({
  book,
  character,
  play,
  at,
  onWho,
  onEquip,
}: {
  book: CharacterBook;
  character: Character;
  play: Play;
  /** パーティーの位置 */
  at: number;
  onWho: (at: number) => void;
  onEquip: (id: string, on: boolean) => void;
}) {
  // 戦闘の中では、リーダーの手番にだけ付け替えられる（#111・#147）
  const b = play.battle;
  const note = b ? `戦闘中は、付け外しに${String(EQUIP_COUNT)}カウント払う` : undefined;
  const locked = play.trial !== undefined || (b !== undefined && turnOf(b)?.key !== pcKey(0));
  const members = membersOf(play);
  const other = at > 0 ? members[at] : undefined;
  return (
    <div className="license-panel">
      <LicenseSwitch
        people={members.map((m, i) => ({
          top: i === 0 ? 'リーダー' : 'パーティー',
          name: m.character.name,
          face: m.character.face,
        }))}
        at={at}
        onPick={onWho}
      />
      {/* 装備の付け外しは、いまはリーダーだけ（#147） */}
      {other ? (
        <License
          key={at}
          book={book}
          character={other.character}
          now={{ hp: other.hp, mp: other.mp }}
          gear={{ items: other.gear }}
        />
      ) : (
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
      )}
    </div>
  );
}
