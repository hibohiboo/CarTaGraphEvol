import type { Card, Joined } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Features, type FoundFeature } from './Features.tsx';
import { Growth } from './Growth.tsx';
import { Trail } from '../trail/Trail.tsx';

/**
 * 結末：場面ごとの足跡（#106）を見せ、もう一度かシナリオ選びへ。
 * 仲間が冒険者として酒場に登録されたら（#147）、そう知らせる。
 * 特徴を見つけていたら（#161）、冒険者に付けるかを選ばせる。
 * 得られる札のあるシナリオなら（#201）、代わりに、1人1枚選ばせる
 */
export function End({
  trail,
  joined,
  found,
  offers,
  isTaken,
  debug,
  onAdopt,
  onAgain,
  onBack,
}: {
  trail: TrailScene[];
  joined: Joined[];
  found: FoundFeature[];
  /** 1人1枚選ぶ札（#201）。得られる札の無いシナリオなら undefined */
  offers?: Offer[] | undefined;
  /** その人が、その札をもう選んだか */
  isTaken: (by: number, card: Card) => boolean;
  /** デバッグモード（#165）なら、足跡に、どの札で特徴が見つかったかを出す */
  debug?: boolean;
  onAdopt: (by: number, card: Card) => void;
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <div className="end">
      {joined.length > 0 ? (
        <p className="joined">
          {joined.map((j) => j.name).join('と')}
          が、冒険者として酒場に登録された。パーティーに空きがあれば入り、無ければ控えになる。
        </p>
      ) : null}
      {offers && offers.length > 0 ? (
        <Growth offers={offers} isTaken={isTaken} onAdopt={onAdopt} />
      ) : null}
      {!offers && found.length > 0 ? (
        <Features found={found} isTaken={isTaken} onAdopt={onAdopt} />
      ) : null}
      <h2>足跡</h2>
      <Trail trail={trail} debug={debug} />
      <div className="row">
        <button type="button" onClick={onAgain}>
          もう一度
        </button>
        <button type="button" className="secondary" onClick={onBack}>
          シナリオ選びへ
        </button>
      </div>
    </div>
  );
}
