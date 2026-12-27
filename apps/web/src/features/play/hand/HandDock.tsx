import { HandWithParty, type PartyHand } from './HandWithParty.tsx';
import type { HandItem } from '../../../components/hand/hand.tsx';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { BlankCard } from './BlankCard.tsx';

/**
 * 画面の下に持つ手札（#11）。白紙のカードを選ぶと、書く欄に替わる。しぼっているときは、ほかのカードに戻れる（#54）
 */
export function HandDock({
  play,
  trail,
  hand,
  items,
  writing,
  who,
  onWriting,
  onPut,
  onUnfocus,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  items: HandItem[];
  writing: boolean;
  who: PartyHand;
  onWriting: (writing: boolean) => void;
  onPut: (card: Card) => void;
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
      <HandWithParty
        who={who}
        items={items}
        onPlay={(it) => {
          if (it.type === 'blank') onWriting(true);
          else onPut(it.card);
        }}
      />
    </div>
  );
}
