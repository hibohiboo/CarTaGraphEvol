import type { Card } from '../domain/card/types.ts';
import { BlankFace } from './BlankFace.tsx';
import { CardView } from './CardView.tsx';
import './hand.css';

/**
 * 手札の見せ方（#11）に共通するもの。手札の1枚は、ふつうの札か白紙の札。
 * 札を選ぶと持ち上がり、「出す」で場に出る（2段にして、押しまちがいで出さない）。
 */
export type HandItem =
  | { type: 'card'; card: Card; label?: string; disabled?: boolean; note?: string }
  | { type: 'blank' };

export interface HandProps {
  items: HandItem[];
  onPlay: (item: HandItem) => void;
}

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

/** 選んだ札を出すボタン。選ぶまでは押せない */
export function playBar(chosen: HandItem | undefined, onPlay: (item: HandItem) => void) {
  return (
    <div className="hand-play">
      <button
        type="button"
        disabled={!chosen}
        onClick={() => {
          if (chosen) onPlay(chosen);
        }}
      >
        {chosen ? `「${nameOf(chosen)}」を出す` : '札を選ぶ'}
      </button>
    </div>
  );
}
