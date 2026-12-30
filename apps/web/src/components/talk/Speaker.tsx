import { useContext } from 'react';
import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES } from '../face/faces.ts';
import { TalkFaces } from './faces.ts';
import gm from './icons/gm.svg';
import type { Turn } from './turns.ts';

/** 名前はとなりに出るので、絵は読み上げない */
export function Speaker({ side, who, face }: Pick<Turn, 'side' | 'who'> & { face?: Face }) {
  const faces = useContext(TalkFaces);
  const icon = { gm, me: face && FACES[face].icon, other: faces[who], note: undefined }[side];
  return (
    <span className="talk-face" aria-hidden>
      {icon ? <img src={icon} alt="" /> : Array.from(who)[0]}
    </span>
  );
}
