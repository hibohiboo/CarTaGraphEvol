import type { Face } from '@cartagraph/core/card/types.ts';
import { FACES } from './faces.ts';
import { PLAIN_FACES } from './looks.ts';
import './face.css';

/** 絵を差し替えても収まるように、明るい紙の枠に入れる。まだ顔を選んでいなければ、枠だけを出す */
export function Portrait({
  face,
  npc = false,
}: {
  face?: Face | undefined;
  /** NPC には、目と口のある絵を出す（#396） */
  npc?: boolean;
}) {
  return (
    <span className="portrait">
      {face ? <img src={(npc ? PLAIN_FACES : FACES)[face].icon} alt="" aria-hidden /> : null}
    </span>
  );
}
