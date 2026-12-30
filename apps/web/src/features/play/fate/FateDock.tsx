import { FATE, RETRY } from '@cartagraph/core/game/party/fate.ts';
import { HandScroll } from '../../../components/hand/HandScroll.tsx';

export function FateDock({ failed, onRoll }: { failed: boolean; onRoll: () => void }) {
  return (
    <div className="hand-dock">
      <HandScroll
        items={[
          {
            type: 'card',
            card: failed ? RETRY : FATE,
            mark: '命',
            label: failed ? '1つの依頼で1回だけ' : '生死判定',
            note: failed ? '振り直す' : '2d6を振る',
          },
        ]}
        onPlay={onRoll}
      />
    </div>
  );
}
