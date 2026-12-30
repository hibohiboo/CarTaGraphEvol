import type { Card } from '@cartagraph/core/card/types.ts';
import type { HandItem } from '../../components/hand/hand.tsx';
import { HandScroll } from '../../components/hand/HandScroll.tsx';
import './create.css';

const LEAVE = 'leave';

const LEAVE_CARD: HandItem = {
  type: 'card',
  card: { id: LEAVE, name: 'やめる', text: '遊ばずに、もどる。', kind: '話術' },
  label: 'もどる',
  mark: '戻',
};

export function CreateHand({
  cards,
  feature,
  onPut,
  onCancel,
}: {
  cards: Card[];
  feature?: 'born';
  onPut: (id: string) => void;
  /** ブラウザの「戻る」で戻れない画面だけに渡す */
  onCancel?: (() => void) | undefined;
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
        items={onCancel ? [...items, LEAVE_CARD] : items}
        onPlay={(it) => {
          if (it.type !== 'card') return;
          if (it.card.id === LEAVE) onCancel?.();
          else onPut(it.card.id);
        }}
      />
    </div>
  );
}
