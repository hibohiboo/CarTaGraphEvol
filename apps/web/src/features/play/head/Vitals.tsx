import { membersOf } from '@cartagraph/core/game/members.ts';
import { maxVitalsOf, type Play } from '@cartagraph/core/game/play.ts';

/** マイナスは0と出す。深さは、生死判定で見せる（#209） */
export function Vitals({ play, hps }: { play: Play; hps?: number[] | undefined }) {
  const members = membersOf(play);
  const party = members.length > 1;
  return (
    <span className="vitals">
      {members.map((m, i) => {
        const max = maxVitalsOf(m);
        const now = Math.max(hps?.[i] ?? m.hp, 0);
        return (
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          <span key={`${String(i)}-${m.character.name}`}>
            {party ? `${m.character.name} ` : ''}HP {now}／{max.hp}
            {max.mp > 0 ? `　MP ${String(m.mp)}／${String(max.mp)}` : ''}
          </span>
        );
      })}
    </span>
  );
}
