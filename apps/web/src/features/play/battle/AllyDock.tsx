import { HandWithParty, type PartyHand } from '../hand/HandWithParty.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import { canMove, type Fighter } from '@cartagraph/core/game/battle.ts';
import type { Move } from '@cartagraph/core/scenario/types.ts';

/** 仲間の行動のカード：カウント・ダメージ・かばう */
function itemOf(f: Fighter, m: Move): HandItem {
  const what = [
    m.damage > 0 ? `ダメージ ${String(m.damage)}` : '',
    m.guard ? '次の手番まで、敵の攻撃を引き受ける' : '',
    m.once ? '1戦闘1回' : '',
  ].filter(Boolean);
  return {
    type: 'card',
    card: { id: m.name, name: m.name, kind: '力', text: `${f.name}の行動` },
    label: `${f.name}・${String(m.count)}カウント`,
    note: what.join('　'),
  };
}

/** 指示する仲間の手番（#109）：その仲間の、出せる行動のカード */
export function AllyDock({
  ally,
  who,
  onMove,
}: {
  ally: Fighter;
  who: PartyHand;
  onMove: (name: string) => void;
}) {
  const moves = ally.moves.filter((m) => canMove(ally, m));
  return (
    <div className="hand-dock">
      <HandWithParty
        who={who}
        items={moves.map((m) => itemOf(ally, m))}
        onPlay={(it) => {
          if (it.type === 'card') onMove(it.card.id);
        }}
      />
    </div>
  );
}
