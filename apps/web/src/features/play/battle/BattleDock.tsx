import { HandScroll } from '../../../components/hand/HandScroll.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import { actNotes, countLabel } from '../../../components/skill/act-note.ts';
import type { Act } from '@cartagraph/core/card/types.ts';
import { FLEE_COUNT } from '@cartagraph/core/game/battle/turn.ts';
import { FLEE } from '@cartagraph/core/game/progress/act.ts';

const actItem = (a: Act): HandItem => ({
  type: 'card',
  card: { id: a.id, name: a.name, kind: a.kind, text: a.text },
  label: countLabel(a),
  note: actNotes(a).join('　'),
});

const FLEE_ITEM: HandItem = {
  type: 'card',
  card: FLEE,
  label: `${FLEE.kind}・${String(FLEE_COUNT)}カウント`,
  note: 'シナリオの決めたシーンへ逃げる',
};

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
      <HandScroll
        items={[...acts.map(actItem), ...(canFlee ? [FLEE_ITEM] : [])]}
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
