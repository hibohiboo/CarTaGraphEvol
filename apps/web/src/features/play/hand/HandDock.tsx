import { HandScroll } from '../../../components/hand/HandScroll.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import type { Card, PlayedCard } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { BlankCard } from './BlankCard.tsx';

export function HandDock({
  play,
  trail,
  hand,
  items,
  writing,
  onWriting,
  onPut,
  onUnfocus,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  items: HandItem[];
  writing: boolean;
  onWriting: (writing: boolean) => void;
  onPut: (card: PlayedCard) => void;
  onUnfocus: () => void;
}) {
  if (writing) {
    return (
      <div className="hand-dock">
        <BlankCard play={play} trail={trail} hand={hand} open />
        <button
          type="button"
          className="secondary"
          onClick={() => {
            onWriting(false);
          }}
        >
          手札に戻す
        </button>
      </div>
    );
  }
  return (
    <div className="hand-dock">
      {play.focus ? (
        <button type="button" className="secondary back-to-hand" onClick={onUnfocus}>
          ほかのカードに戻る
        </button>
      ) : null}
      <HandScroll
        items={items}
        onPlay={(it) => {
          if (it.type === 'blank') onWriting(true);
          else onPut(it.card);
        }}
      />
    </div>
  );
}
