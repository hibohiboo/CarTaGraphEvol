import type { Joined } from '@cartagraph/core/card/types.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../trail/Trail.tsx';

/**
 * 結末：場面ごとの足跡（#106）を見せ、もう一度かシナリオ選びへ。
 * 仲間が冒険者として酒場に登録されたら（#147）、そう知らせる
 */
export function End({
  trail,
  joined,
  onAgain,
  onBack,
}: {
  trail: TrailScene[];
  joined: Joined[];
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
      <h2>足跡</h2>
      <Trail trail={trail} />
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
