import type { Art } from '../credit/credit.ts';
import './face.css';

/** 絵を差し替えても収まるように、明るい紙の枠に入れる。まだ顔を選んでいなければ、枠だけを出す */
export function Portrait({ art }: { art?: Art | undefined }) {
  return <span className="portrait">{art ? <img src={art.icon} alt="" aria-hidden /> : null}</span>;
}
