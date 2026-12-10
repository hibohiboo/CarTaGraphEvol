import { abilitiesOf, handOf, jobOf, traitOf } from '@cartagraph/core/card/character.ts';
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
  /** 遊んでいる途中なら、いまの HP・MP（#100）。無ければ最大だけを見せる */
  now?: { hp: number; mp: number };
}

/** 遊んでいる途中ならいまの値と最大、そうでなければ最大だけ */
const gauge = (cur: number | undefined, max: number) =>
  cur === undefined ? String(max) : `${String(cur)}／${String(max)}`;

/**
 * 冒険者証（キャラクターシート）：名前・生まれ・職業と、HP・MP（#100）・能力値（#72）・手札。
 * 遊んでいる途中では、仲間（人ごとの冒険者証。#76）・持ち物と、いまの HP・MP も見せる（#74）
 */
export function License({ book, character: ch, during, now }: Props) {
  const abilities = abilitiesOf(book, ch);
  const job = jobOf(book, ch);
  return (
    <div className="license">
      <p className="license-top">冒険者証</p>
      <p className="license-name">{ch.name}</p>
      <p className="license-meta">
        生まれ：{traitOf(book.origins, ch.origin).name}　職業：{job.name}
      </p>
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilities[k] ?? 0)}`).join('　')}
      </p>
      <p className="license-vitals">
        HP {gauge(now?.hp, job.hp)}
        {job.mp > 0 ? `　MP ${gauge(now?.mp, job.mp)}` : null}
      </p>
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
