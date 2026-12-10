import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { Trail } from '../trail/Trail.tsx';

/** 結末：場面ごとの足跡（#106）を見せ、もう一度かシナリオ選びへ */
export function End({
  trail,
  onAgain,
  onBack,
}: {
  trail: TrailScene[];
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <div className="end">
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
