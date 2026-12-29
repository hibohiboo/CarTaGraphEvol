import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { Trail } from '../../../components/trail/Trail.tsx';
import { useOpenAtBottom } from './useOpenAtBottom.ts';

export function RoadScene({ trail, debug }: { trail: TrailScene[]; debug: boolean | undefined }) {
  useOpenAtBottom();
  return (
    <div className="road">
      <Trail trail={trail} here debug={debug} />
    </div>
  );
}
