import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES } from './faces.ts';
import './face.css';

/** 絵を差し替えても収まるように、明るい紙の枠に入れる。まだ顔を選んでいなければ、枠だけを出す */
export function Portrait({ face }: { face?: Face | undefined }) {
  return (
    <span className="portrait">
      {face ? <img src={FACES[face].icon} alt="" aria-hidden /> : null}
    </span>
  );
}
