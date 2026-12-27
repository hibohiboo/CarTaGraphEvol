import { HandScroll } from '../../../components/hand/HandScroll.tsx';
import type { HandProps } from '../../../components/hand/hand.tsx';
import { PartyStrip } from '../../../components/party/PartyStrip.tsx';
import { PlaceCard } from '../../../components/party/PlaceCard.tsx';
import { PARTY } from '../../../components/party/places.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { PartySheet } from '../head/usePartySheet.ts';

/** 手札の左端に「パーティー」のカードを出すのに要るもの */
export interface PartyHand {
  book: CharacterBook;
  party: Character[];
  sheet: PartySheet;
}

/**
 * 左端に「パーティー」のカードがある手札（#197）。シーンでも戦闘でも同じ。押すと、手札の上に顔ぶれを開く。
 * カードを選んでいるあいだは、手札を広く使えるように、どちらも隠す（hand.css）。カードを出したら、顔ぶれは閉じる
 */
export function HandWithParty({
  items,
  onPlay,
  who: { book, party, sheet },
}: HandProps & { who: PartyHand }) {
  return (
    <>
      {sheet.open ? <PartyStrip book={book} party={party} onWho={sheet.look} /> : null}
      <HandScroll
        items={items}
        onPlay={(it) => {
          sheet.close();
          onPlay(it);
        }}
        lead={<PlaceCard art={PARTY} open={sheet.open} onPut={sheet.toggle} />}
      />
    </>
  );
}
