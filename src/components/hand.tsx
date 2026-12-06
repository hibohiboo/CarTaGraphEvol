import type { Card } from '../domain/card/types.ts';
import type { Beat } from '../domain/scenario/types.ts';
import { BlankFace } from './BlankFace.tsx';
import { CardView } from './CardView.tsx';
import './hand.css';

/**
 * 手札（#11）の1枚は、ふつうの札か白紙の札。
 * 札を選ぶと持ち上がり、「出す」で場に出る（2段にして、押しまちがいで出さない）。上へはじいても出せる。
 */
export type HandItem =
  | { type: 'card'; card: Card; label?: string; disabled?: boolean; note?: string }
  | { type: 'blank' };

export interface HandProps {
  items: HandItem[];
  onPlay: (item: HandItem) => void;
}

/** 場面で持つ手札：場面の札・自分の札（この場面でもう出した札は出せない）・白紙の札 */
export const handItems = (beat: Beat, hand: Card[], tried: string[]): HandItem[] => [
  ...beat.sceneCards.map((c): HandItem => ({
    type: 'card',
    card: c.card,
    label: `場面の札・${c.card.kind}`,
  })),
  ...hand.map((card): HandItem =>
    tried.includes(card.id)
      ? { type: 'card', card, disabled: true, note: 'この場面では、もう出した' }
      : { type: 'card', card },
  ),
  { type: 'blank' },
];

export const keyOf = (item: HandItem): string => (item.type === 'blank' ? '白紙' : item.card.id);

export const nameOf = (item: HandItem): string =>
  item.type === 'blank' ? '白紙の札' : item.card.name;

/** 手札の1枚の面 */
export function face(item: HandItem, onSelect: () => void) {
  if (item.type === 'blank') return <BlankFace onPlay={onSelect} />;
  return (
    <CardView
      card={item.card}
      onPlay={onSelect}
      {...(item.label === undefined ? {} : { label: item.label })}
      {...(item.disabled === undefined ? {} : { disabled: item.disabled })}
      {...(item.note === undefined ? {} : { note: item.note })}
    />
  );
}

/** 選んだ札を出すボタン。選ぶまでは、出し方の案内だけを小さく出す */
export function playBar(chosen: HandItem | undefined, onPlay: (item: HandItem) => void) {
  if (!chosen) return <p className="hand-hint">札を選ぶか、上へはじいて出す</p>;
  return (
    <div className="hand-play">
      <button
        type="button"
        onClick={() => {
          onPlay(chosen);
        }}
      >
        「{nameOf(chosen)}」を出す
      </button>
    </div>
  );
}
