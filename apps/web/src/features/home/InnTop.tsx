import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { Credits } from '../../components/credit/Credits.tsx';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import type { Roster } from '../../lib/roster.ts';
import { INN } from './inn/art.ts';
import { PartyStrip } from './PartyStrip.tsx';
import { goInn } from './useInnPage.ts';

/**
 * 酒場のトップ（#183）：宿帳と掲示板の2枚の札と、いまのパーティー。
 * 札を押すと、それぞれのページへ移る
 */
export function InnTop({
  book,
  roster,
  playable,
  posted,
}: {
  book: CharacterBook;
  roster: Roster;
  /** いまのパーティーで受けられる依頼の数 */
  playable: number;
  /** 貼ってある貼り紙の数（準備中を含む） */
  posted: number;
}) {
  return (
    <>
      <div className="hand tall inn-top">
        <ChoiceCard
          top={INN.ledger.label}
          picture={<img src={INN.ledger.icon} alt="" aria-hidden />}
          name="冒険者の名簿"
          text={`${String(roster.list.length)}人が登録。`}
          note="パーティーを組む"
          onChoose={() => {
            goInn('ledger');
          }}
        />
        <ChoiceCard
          top={INN.board.label}
          picture={<img src={INN.board.icon} alt="" aria-hidden />}
          name="依頼の貼り紙"
          text={`${String(playable)}件を受けられる。`}
          note={`貼り紙 ${String(posted)}枚`}
          onChoose={() => {
            goInn('board');
          }}
        />
      </div>
      <h2>
        パーティー（{roster.party.length}／{PARTY_MAX}人）
      </h2>
      <PartyStrip book={book} roster={roster} />
      <Credits credits={[INN.ledger.credit, INN.board.credit]} />
    </>
  );
}
