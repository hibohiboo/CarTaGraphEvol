import { battleOf } from '@cartagraph/core/game/play.ts';
import { leaderOf } from '@cartagraph/core/game/party/members.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { License } from '../../../components/license/License.tsx';
import { LicenseSwitch } from '../../../components/license/LicenseSwitch.tsx';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { carriedBy } from '@cartagraph/core/game/party/split.ts';
import { metOf } from '@cartagraph/core/game/party/companions.ts';
import { pcKey, turnOf } from '@cartagraph/core/game/battle/battle.ts';
import { EQUIP_COUNT } from '@cartagraph/core/game/party/gear.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { epithetOf } from '@cartagraph/core/scenario/natures.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** 二手に分かれているあいだは、組ごとに、持っている物を見せる（#419） */
function duringOf(play: Play, at: number) {
  const carried = carriedBy(play, at);
  if (!carried) return {};
  return {
    during: {
      met: metOf(play.scenario, carried),
      items: carried.filter((d) => d.group === '持ち物').map((d) => d.card),
    },
  };
}

export function PlayLicense({
  book,
  play,
  scenarios,
  at,
  onWho,
  onEquip,
}: {
  book: CharacterBook;
  play: Play;
  scenarios: Scenario[];
  /** パーティーの位置 */
  at: number;
  onWho: (at: number) => void;
  onEquip: (id: string, on: boolean) => void;
}) {
  // 戦闘の中では、リーダーの手番にだけ付け替えられる（#111・#147）
  const b = battleOf(play);
  const note = b ? `戦闘中は、付け外しに${String(EQUIP_COUNT)}カウント払う` : undefined;
  const locked = play.now.in === 'trial' || (b !== undefined && turnOf(b)?.key !== pcKey(0));
  const members = play.party;
  const lead = leaderOf(members);
  const other = at > 0 ? members[at] : undefined;
  const during = duringOf(play, at);
  return (
    <div className="license-panel">
      <LicenseSwitch
        people={members.map((m, i) => ({
          top: i === 0 ? 'リーダー' : 'パーティー',
          name: m.character.name,
          art: faceArtOf(m.character),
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
          epithet={epithetOf(scenarios, other.character.keepsakes)}
          {...during}
          now={{ hp: other.hp, mp: other.mp }}
          gear={{ items: other.gear }}
        />
      ) : (
        <License
          book={book}
          character={lead.character}
          epithet={epithetOf(scenarios, lead.character.keepsakes)}
          {...during}
          now={{ hp: lead.hp, mp: lead.mp }}
          gear={{
            items: lead.gear,
            control: { onToggle: onEquip, locked, ...(note ? { note } : {}) },
          }}
        />
      )}
    </div>
  );
}
