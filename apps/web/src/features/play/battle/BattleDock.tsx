import { HandScroll } from '../../../components/hand/HandScroll.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import type { Act } from '@cartagraph/core/card/types.ts';

/** 技の札の見出しと書き添え：カウント・ダメージ・払うもの（#104） */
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

/** 戦闘の手札（#104）：出せる技と、逃げる */
export function BattleDock({
  acts,
  canFlee,
  onAct,
}: {
  acts: Act[];
  canFlee: boolean;
  onAct: (a: Act | 'flee') => void;
}) {
  return (
    <div className="hand-dock">
      {canFlee ? (
        <button
          type="button"
          className="secondary back-to-hand"
          onClick={() => {
            if (window.confirm('戦いから逃げますか？')) onAct('flee');
          }}
        >
          逃げる
        </button>
      ) : null}
      <HandScroll
        items={acts.map(itemOf)}
        onPlay={(it) => {
          const a = it.type === 'card' ? acts.find((x) => x.id === it.card.id) : undefined;
          if (a) onAct(a);
        }}
      />
    </div>
  );
}
