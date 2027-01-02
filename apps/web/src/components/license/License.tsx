import {
  abilitiesOf,
  abilityLines,
  birthOf,
  handOf,
  isJoined,
  isChild,
  jobOf,
  originOf,
  profileOf,
  statsOf,
  upText,
} from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { ReactNode } from 'react';
import type { Met } from '@cartagraph/core/game/party/companions.ts';
import { Glyph } from '../glyph/Glyph.tsx';
import { abilityGlyph } from '../glyph/glyphs.ts';
import { BirthView } from '../card/BirthView.tsx';
import { CardView } from '../card/CardView.tsx';
import { Credits } from '../credit/Credits.tsx';
import { faceArtOf, faceArtsOf } from '../face/faces.ts';
import { PLAIN_FACES } from '../face/looks.ts';
import { skillsOf } from '@cartagraph/core/card/growth.ts';
import { SkillList } from '../skill/SkillList.tsx';
import { CompanionLicense } from './CompanionLicense.tsx';
import { LicenseHead } from './LicenseHead.tsx';
import { GearList, type GearControl } from './GearList.tsx';
import { maxVitalsOf } from '@cartagraph/core/game/party/members.ts';
import { startingGear, type Equip } from '@cartagraph/core/game/party/gear.ts';
import './license.css';

interface Props {
  book: CharacterBook;
  character: Character;
  epithet?: string | undefined;
  /** 遊んでいる途中だけ渡す */
  during?: { met: Met[]; items: Card[] };
  /** 無ければ、最大だけを見せる */
  now?: { hp: number; mp: number };
  /** 無ければ、職業の初めの装備を見せる */
  gear?: { items: Equip[]; control?: GearControl };
  /** 無ければ、顔を変えられない */
  onFace?: (face: Face) => void;
  /** 無ければ、技を入れ替えられない */
  onToggle?: ((id: string) => void) | undefined;
  children?: ReactNode;
}

const gauge = (cur: number | undefined, max: number) =>
  cur === undefined ? String(max) : `${String(Math.max(cur, 0))}／${String(max)}`;

const vitals = (now: Props['now'], max: { hp: number; mp: number }) =>
  `HP ${gauge(now?.hp, max.hp)}${max.mp > 0 ? `　MP ${gauge(now?.mp, max.mp)}` : ''}`;

const creditsOf = (ch: Character, met: Met[] = []) => [
  ...[faceArtOf(ch)].flatMap((art) => (art ? [art.credit] : [])),
  ...met.flatMap(({ companion: { face } }) => (face ? PLAIN_FACES[face].credit : [])),
];

const metaOf = (book: CharacterBook, ch: Character) =>
  isJoined(ch) || isChild(ch)
    ? profileOf(book, ch)
    : [`生まれ：${originOf(book, ch).name}`, `職業：${jobOf(book, ch).name}`].map((t) => (
        <span key={t}>{t}</span>
      ));

export function License({
  book,
  character: ch,
  epithet,
  during,
  now,
  gear,
  onFace,
  onToggle,
  children,
}: Props) {
  const birth = birthOf(book, ch);
  const items = gear?.items ?? startingGear(book, ch);
  const max = maxVitalsOf({ stats: statsOf(book, ch), gear: items });
  return (
    <div className="license">
      <LicenseHead
        top="冒険者証"
        name={ch.name}
        meta={metaOf(book, ch)}
        epithet={epithet}
        face={ch.face}
        arts={faceArtsOf(ch)}
        onFace={onFace}
      />
      <p className="license-abilities">
        {abilityLines(abilitiesOf(book, ch)).map(({ kind, text }) => (
          <span key={kind}>
            <Glyph of={abilityGlyph(kind)} /> {text}
          </span>
        ))}
      </p>
      <p className="license-vitals">{vitals(now, max)}</p>
      <SkillList skills={skillsOf(book, ch)} onToggle={onToggle} />
      <p className="lbl">冒険者デッキ</p>
      <div className="hand">
        {birth ? <BirthView birth={birth} /> : null}
        {handOf(book, ch).map((c) => (
          <CardView
            key={c.id}
            card={c}
            {...(upText(c) || ch.features?.some((f) => f.id === c.id)
              ? { feature: 'found', note: upText(c) }
              : {})}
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
