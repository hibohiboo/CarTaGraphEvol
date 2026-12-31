import { useContext } from 'react';
import type { Art } from '../credit/credit.ts';
import { Mark } from '../mark/Mark.tsx';
import { type TalkFace, TalkFaces } from './faces.ts';
import gm from './icons/gm.svg';
import type { Turn } from './turns.ts';

/** 無い表情は検査で止まる。書いている途中でも、いつもの絵は出す */
const iconOf = ({ icon, looks }: TalkFace, look = ''): string | undefined =>
  looks?.[look]?.icon ?? icon;

/** 名前はとなりに出るので、絵は読み上げない */
export function Speaker({
  turn: { side, who, look, mark },
  me,
}: {
  turn: Turn;
  /** 遊ぶ人の顔 */
  me?: Art | undefined;
}) {
  const known = useContext(TalkFaces)[who] ?? {};
  const drawn = iconOf(known, look);
  const icon = {
    gm,
    me: me?.icon,
    ours: drawn,
    other: drawn,
    note: undefined,
  }[side];
  const person = side === 'me' ? me : side !== 'gm' && known.looks;
  return (
    <span className={person ? 'talk-face is-person' : 'talk-face'} aria-hidden>
      <span className="talk-pic">{icon ? <img src={icon} alt="" /> : Array.from(who)[0]}</span>
      {mark ? <Mark name={mark} /> : null}
    </span>
  );
}
