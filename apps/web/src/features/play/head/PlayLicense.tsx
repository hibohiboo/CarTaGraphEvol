import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { metOf } from '@cartagraph/core/game/companions.ts';
import { pcKey, turnOf } from '@cartagraph/core/game/battle.ts';
import { EQUIP_COUNT } from '@cartagraph/core/game/gear.ts';
import { membersOf } from '@cartagraph/core/game/members.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../../../components/trail/Trail.tsx';

/**
 * 遊んでいる途中に開く冒険者証（#74）。出会った仲間・持ち物と、いまの HP・MP（#100）、ここまでの足跡（#106）も見せる。
 * 装備はここで付け外しする（#111）。パーティーで遊んでいるときは、1人ずつ見て、顔の札で切り替える（#195）
 */
export function PlayLicense({
  book,
  character,
  play,
  trail,
  at,
  onWho,
  onEquip,
}: {
  book: CharacterBook;
  character: Character;
  play: Play;
  trail: TrailScene[];
  /** パーティーの何番目の冒険者証か */
  at: number;
  onWho: (at: number) => void;
  /** 装備を付け外しする（#111） */
  onEquip: (id: string, on: boolean) => void;
}) {
  // 生死判定の最中（#209）は付け替えられない。戦闘の中では、リーダーの手番にだけ、カウントを払って付け替えられる（#111・#147）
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
      <h3 className="lbl">足跡</h3>
      <Trail trail={trail} />
    </div>
  );
}
