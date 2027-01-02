import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { iconOf } from '../CountIcon.tsx';

/** 絵の無い者は、マスの印と同じ字を大きく出す */
export function FighterArt({ f, art }: { f: Fighter; art: string | undefined }) {
  return (
    <span className={`fighter-art side-${f.side}`}>
      {art ? <img src={art} alt="" aria-hidden /> : <b aria-hidden>{iconOf(f)}</b>}
    </span>
  );
}
