import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import type { Roster } from '../../lib/roster.ts';
import { PartyStrip } from './PartyStrip.tsx';
import { goInn } from './useInnPage.ts';

/**
 * 酒場のトップ（#183）：宿帳と貼り紙の2枚の札と、いまのパーティー。
 * 札を押すと、それぞれのページへ移る
 */
export function InnTop({
  book,
  roster,
  playable,
  posted,
  coming,
}: {
  book: CharacterBook;
  roster: Roster;
  /** いまのパーティーで受けられる依頼の数 */
  playable: number;
  /** 貼ってある依頼の数（準備中を除く） */
  posted: number;
  coming: number;
}) {
  return (
    <>
      <div className="hand tall inn-top">
        <ChoiceCard
          top="宿帳"
          name="冒険者の名簿"
          text={`${String(roster.list.length)}人が登録している。パーティーを組む・新しく登録する。`}
          note={`パーティー ${String(roster.party.length)}／${String(PARTY_MAX)}人`}
          onChoose={() => {
            goInn('ledger');
          }}
        />
        <ChoiceCard
          top="貼り紙"
          name="依頼"
          text={`いまのパーティーで受けられる依頼が${String(playable)}件。`}
          note={`${String(posted)}件${coming > 0 ? `・準備中${String(coming)}件` : ''}`}
          onChoose={() => {
            goInn('board');
          }}
        />
      </div>
      <h2>
        パーティー（{roster.party.length}／{PARTY_MAX}人）
      </h2>
      <PartyStrip book={book} roster={roster} />
    </>
  );
}
