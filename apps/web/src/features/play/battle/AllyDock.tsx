import { HandWithParty, type PartyHand } from '../hand/HandWithParty.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import { canMove, type Fighter } from '@cartagraph/core/game/battle/battle.ts';
import type { Move } from '@cartagraph/core/scenario/types.ts';

function moveItem(f: Fighter, m: Move): HandItem {
  const what = [
    m.damage > 0 ? `ダメージ ${String(m.damage)}` : '',
    m.guard ? '次の手番まで、敵の攻撃を引き受ける' : '',
    m.once ? '1戦闘1回' : '',
  ].filter(Boolean);
  return {
    type: 'card',
    card: { id: m.name, name: m.name, kind: '力わざ', text: `${f.name}の行動` },
    label: `${f.name}・${String(m.count)}カウント`,
    note: what.join('　'),
  };
}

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
        items={moves.map((m) => moveItem(ally, m))}
        onPlay={(it) => {
          if (it.type === 'card') onMove(it.card.id);
        }}
      />
    </div>
  );
}
