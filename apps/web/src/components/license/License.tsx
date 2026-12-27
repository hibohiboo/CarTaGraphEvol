import {
  abilitiesOf,
  handOf,
  isJoined,
  isChild,
  jobOf,
  originOf,
  profileOf,
} from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { ReactNode } from 'react';
import type { Met } from '@cartagraph/core/game/companions.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { CardView } from '../card/CardView.tsx';
import { Credits } from '../credit/Credits.tsx';
import { FACES, NO_FACE } from '../face/faces.ts';
import { CompanionLicense } from './CompanionLicense.tsx';
import { LicenseHead } from './LicenseHead.tsx';
import { GearList, type GearControl } from './GearList.tsx';
import { bonusOf, startingGear, type Equip } from '@cartagraph/core/game/gear.ts';
import './license.css';

interface Props {
  book: CharacterBook;
  character: Character;
  /** 遊んでいる途中なら、いっしょにいる仲間（#74・#76）と、持ち物のカード（#74） */
  during?: { met: Met[]; items: Card[] };
  /** 遊んでいる途中なら、いまの HP・MP（#100）。無ければ最大だけを見せる */
  now?: { hp: number; mp: number };
  /** 遊んでいる途中なら、持っている装備と、付け外しの手立て（#111）。無ければ職業の初めの装備を見せる */
  gear?: { items: Equip[]; control?: GearControl };
  /** 顔を変える（#193）。無ければ変えられない */
  onFace?: (face: Face) => void;
  /** 利用素材の上に置くもの（冒険の記憶。#205） */
  children?: ReactNode;
}

/** 遊んでいる途中ならいまの値と最大、そうでなければ最大だけ */
const gauge = (cur: number | undefined, max: number) =>
  cur === undefined ? String(max) : `${String(Math.max(cur, 0))}／${String(max)}`;

/** HP・MP の行。最大は装備を入れたもの（#111）。MP の無い職業は HP だけ */
const vitals = (now: Props['now'], max: { hp: number; mp: number }) =>
  `HP ${gauge(now?.hp, max.hp)}${max.mp > 0 ? `　MP ${gauge(now?.mp, max.mp)}` : ''}`;

/** この冒険者証に貼ってある顔（冒険者と、いっしょにいる仲間）の出どころ */
const creditsOf = (ch: Character, met: Met[] = []) =>
  [ch.face, ...met.map((m) => m.companion.face)].map((f) => FACES[f ?? NO_FACE].credit);

/** 名前の下の素性。生まれと職業を1行ずつ。仲間から加わった冒険者（#147）と子供（#218）は、ひと続きで */
const metaOf = (book: CharacterBook, ch: Character) =>
  isJoined(ch) || isChild(ch)
    ? profileOf(book, ch)
    : [`生まれ：${originOf(book, ch).name}`, `職業：${jobOf(book, ch).name}`].map((t) => (
        <span key={t}>{t}</span>
      ));

/**
 * 冒険者証（キャラクターシート）：名前・生まれ・職業と、HP・MP（#100）・能力値（#72）・冒険者デッキ（持っているカードのすべて。#220）・装備と袋（#111）。
 * 顔（#193）は名前の横に貼り、使っている絵の「利用素材」をいちばん下に置く。
 * 遊んでいる途中では、仲間（人ごとの冒険者証。#76）・持ち物と、いまの HP・MP も見せる（#74）
 */
export function License({ book, character: ch, during, now, gear, onFace, children }: Props) {
  const abilities = abilitiesOf(book, ch);
  const job = jobOf(book, ch);
  const items = gear?.items ?? startingGear(book, ch);
  const bonus = bonusOf(items);
  const max = { hp: job.hp + bonus.hp, mp: job.mp + bonus.mp };
  return (
    <div className="license">
      <LicenseHead
        top="冒険者証"
        name={ch.name}
        meta={metaOf(book, ch)}
        face={ch.face}
        onFace={onFace}
      />
      <p className="license-abilities">
        {KINDS.map((k) => `${k} ${String(abilities[k] ?? 0)}`).join('　')}
      </p>
      <p className="license-vitals">{vitals(now, max)}</p>
      <p className="lbl">冒険者デッキ</p>
      <div className="hand">
        {handOf(book, ch).map((c) => (
          <CardView
            key={c.id}
            card={c}
            {...(ch.features?.some((f) => f.id === c.id) ? { note: '特徴' } : {})}
          />
        ))}
      </div>
      <GearList gear={items} {...(gear?.control ? { control: gear.control } : {})} />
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
      {children}
      <Credits credits={creditsOf(ch, during?.met)} />
    </div>
  );
}
