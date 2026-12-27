import { FATE, RETRY } from '@cartagraph/core/game/fate/fate.ts';
import { HandWithParty, type PartyHand } from '../hand/HandWithParty.tsx';

/** 生死判定の手札（#209）：振るカードが1枚。失敗して、運命のカードが残っていれば、そのカードに替わる */
export function FateDock({
  failed,
  who,
  onRoll,
}: {
  failed: boolean;
  who: PartyHand;
  onRoll: () => void;
}) {
  return (
    <div className="hand-dock">
      <HandWithParty
        who={who}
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
