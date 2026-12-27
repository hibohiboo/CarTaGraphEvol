import { HandWithParty, type PartyHand } from '../hand/HandWithParty.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import type { Act } from '@cartagraph/core/card/types.ts';
import { FLEE_COUNT } from '@cartagraph/core/game/battle.ts';
import { FLEE } from '@cartagraph/core/game/play.ts';

/** 技のカードの見出しと書き添え：カウント・ダメージ・払うもの（#104） */
function itemOf(a: Act): HandItem {
  const cost = [a.mp ? `MP ${String(a.mp)}` : '', a.hp ? `HP ${String(a.hp)}` : '']
    .filter(Boolean)
    .join('・');
  const how = [a.all ? '敵の全員に' : '', a.sure ? '必ず当たる' : ''].filter(Boolean).join('・');
  return {
    type: 'card',
    card: { id: a.id, name: a.name, kind: a.kind, text: a.text },
    label: `${a.kind}・${String(a.count)}カウント`,
    note: [`ダメージ ${String(a.damage)}`, how, cost ? `払う：${cost}` : '']
      .filter(Boolean)
      .join('　'),
  };
}

/** 逃げるのカード（#123）：逃げられる戦闘でだけ配る */
const FLEE_ITEM: HandItem = {
  type: 'card',
  card: FLEE,
  label: `${FLEE.kind}・${String(FLEE_COUNT)}カウント`,
  note: 'シナリオの決めたシーンへ逃げる',
};

/** 戦闘の手札（#104）：出せる技と、逃げられる戦闘なら逃げるのカード（#123）。どれもカードとして出す */
export function BattleDock({
  acts,
  canFlee,
  who,
  onAct,
}: {
  acts: Act[];
  canFlee: boolean;
  who: PartyHand;
  onAct: (a: Act | 'flee') => void;
}) {
  return (
    <div className="hand-dock">
      <HandWithParty
        who={who}
        items={[...acts.map(itemOf), ...(canFlee ? [FLEE_ITEM] : [])]}
        onPlay={(it) => {
          if (it.type !== 'card') return;
          const a = acts.find((x) => x.id === it.card.id);
          if (a) onAct(a);
          else if (it.card.id === FLEE.id) onAct('flee');
        }}
      />
    </div>
  );
}
