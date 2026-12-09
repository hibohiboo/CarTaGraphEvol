import { abilitiesOf, handOf, traitOf } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Met } from '@cartagraph/core/game/companions.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { CardView } from '../card/CardView.tsx';
import { CompanionLicense } from './CompanionLicense.tsx';
import './license.css';

interface Props {
  book: CharacterBook;
  character: Character;
  /** 遊んでいる途中なら、いっしょにいる仲間（#74・#76）と、持ち物の札（#74） */
  during?: { met: Met[]; items: Card[] };
  /** 遊んでいる途中で、シナリオに傷の限度があれば、いまの傷と限度（#74） */
  wounds?: { hurt: number; limit: number };
}

/**
 * 冒険者証（キャラクターシート）：名前・生まれ・得意と、能力値（#72）・手札。
 * 遊んでいる途中では、仲間（人ごとの冒険者証。#76）・持ち物と傷も見せる（#74）
 */
export function License({ book, character: ch, during, wounds }: Props) {
  const abilities = abilitiesOf(book, ch);
  return (
    <div className="license">
      <p className="license-top">冒険者証</p>
      <p className="license-name">{ch.name}</p>
      <p className="license-meta">
        生まれ：{traitOf(book.origins, ch.origin).name}　得意：
        {traitOf(book.fortes, ch.forte).name}
      </p>
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilities[k] ?? 0)}`).join('　')}
      </p>
      {wounds ? (
        <p className="license-wounds">
          傷 {String(wounds.hurt)}／{String(wounds.limit)}
        </p>
      ) : null}
      <p className="lbl">手札</p>
      <div className="hand">
        {handOf(book, ch).map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>
      {during ? (
        <>
          <p className="lbl">仲間</p>
          {during.met.length > 0 ? (
            during.met.map((m) => <CompanionLicense key={m.id} met={m} />)
          ) : (
            <p className="license-none">まだ無い</p>
          )}
          <p className="lbl">持ち物</p>
          {during.items.length > 0 ? (
            <div className="hand">
              {during.items.map((c) => (
                <CardView key={c.id} card={c} />
              ))}
            </div>
          ) : (
            <p className="license-none">まだ無い</p>
          )}
        </>
      ) : null}
    </div>
  );
}
