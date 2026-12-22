import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES, NO_FACE } from './faces.ts';
import './face.css';

/** 冒険者の顔（#193）。絵を差し替えても収まるように、明るい紙の枠に入れる。まだ選んでいなければフード */
export function Portrait({ face = NO_FACE }: { face?: Face | undefined }) {
  return (
    <span className="portrait">
      <img src={FACES[face].icon} alt="" aria-hidden />
    </span>
  );
}
