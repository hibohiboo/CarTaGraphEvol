import type { Card } from '@cartagraph/core/card/types.ts';
import type { HandItem } from '../../components/hand/hand.tsx';
import { HandScroll } from '../../components/hand/HandScroll.tsx';
import './create.css';

const LEAVE = 'leave';

const leaveCard = (text: string): HandItem => ({
  type: 'card',
  card: { id: LEAVE, name: 'やめる', text, kind: '話術' },
  label: 'もどる',
  mark: '戻',
});

export function CreateHand({
  cards,
  feature,
  leave,
  onPut,
  onCancel,
}: {
  cards: Card[];
  feature?: 'born';
  leave: string;
  onPut: (id: string) => void;
  onCancel: () => void;
}) {
  const items = cards.map((card): HandItem => ({
    type: 'card',
    group: 'このシーンの行動',
    card,
    ...(feature ? { feature } : {}),
  }));
  return (
    <div className="hand-dock create-hand">
      <HandScroll
        wide
        isQuick={(it) => feature === undefined && it.type === 'card' && it.card.id !== LEAVE}
        items={[...items, leaveCard(leave)]}
        onPlay={(it) => {
          if (it.type !== 'card') return;
          if (it.card.id === LEAVE) onCancel();
          else onPut(it.card.id);
        }}
      />
    </div>
  );
}
