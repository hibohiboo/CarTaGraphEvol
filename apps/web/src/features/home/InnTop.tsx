import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import { Credits } from '../../components/credit/Credits.tsx';
import type { Roster } from '../../lib/roster.ts';
import { INN } from './inn/art.ts';
import { PartyStrip } from './PartyStrip.tsx';

/** 酒場のトップ（#183）：いまのパーティー。行き先の札は、下の手札に持つ（#195） */
export function InnTop({
  book,
  roster,
  playable,
  onWho,
}: {
  book: CharacterBook;
  roster: Roster;
  /** いまのパーティーで受けられる依頼の数 */
  playable: number;
  /** 顔ぶれの札を押したとき：名簿の i 番目の冒険者証を見る */
  onWho: (i: number) => void;
}) {
  return (
    <>
      <p className="lead">
        {playable > 0
          ? `掲示板に、受けられる依頼が${String(playable)}件貼ってある。`
          : 'いまのパーティーで受けられる依頼は無い。'}
      </p>
      <h2>
        パーティー（{roster.party.length}／{PARTY_MAX}人）
      </h2>
      <PartyStrip book={book} roster={roster} onWho={onWho} />
      <Credits credits={Object.values(INN).map((a) => a.credit)} />
    </>
  );
}
