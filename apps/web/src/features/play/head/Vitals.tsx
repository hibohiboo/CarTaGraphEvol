import { membersOf } from '@cartagraph/core/game/members.ts';
import { maxOf, type Play } from '@cartagraph/core/game/play.ts';

/**
 * 上の帯の HP・MP（#100）。最大は装備を入れたもの（#111）。マイナスは0と出す（深さは生死判定で見せる。#209）。MP の無い職業は HP だけ。
 * hps を渡すと、HP はその値を出す（戦闘の知らせを読んでいるあいだ、ボードと合わせる。#115）。
 * パーティーで遊ぶとき（#147）は、人ごとに名前を添えて並べる
 */
export function Vitals({ play, hps }: { play: Play; hps?: number[] | undefined }) {
  const members = membersOf(play);
  const party = members.length > 1;
  return (
    <span className="vitals">
      {members.map((m, i) => {
        const max = maxOf(m);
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
