import { useContext } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES } from '../face/faces.ts';
import { type TalkFace, TalkFaces } from './faces.ts';
import gm from './icons/gm.svg';
import type { Turn } from './turns.ts';

/** 無い表情は検査で止まる。書いている途中でも、いつもの絵は出す */
const iconOf = ({ icon, looks }: TalkFace, look = ''): string | undefined =>
  looks?.[look]?.icon ?? icon;

/** 名前はとなりに出るので、絵は読み上げない */
export function Speaker({
  side,
  who,
  look,
  face,
}: Pick<Turn, 'side' | 'who' | 'look'> & { face?: Face }) {
  const known = useContext(TalkFaces)[who] ?? {};
  const icon = {
    gm,
    me: face && FACES[face].icon,
    other: iconOf(known, look),
    note: undefined,
  }[side];
  const person = side === 'me' || (side === 'other' && known.looks);
  return (
    <span className={person ? 'talk-face is-person' : 'talk-face'} aria-hidden>
      {icon ? <img src={icon} alt="" /> : Array.from(who)[0]}
    </span>
  );
}
