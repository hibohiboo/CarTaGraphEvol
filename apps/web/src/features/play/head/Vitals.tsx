import { membersOf } from '@cartagraph/core/game/members.ts';
import { maxOf, type Play } from '@cartagraph/core/game/play.ts';

/**
 * 上の帯の HP・MP（#100）。最大は装備を入れたもの（#111）。MP の無い職業は HP だけ。
 * hp を渡すと、リーダーの HP はその値を出す（戦闘の知らせを読んでいるあいだ、盤と合わせる。#115）。
 * パーティーで遊ぶとき（#147）は、人ごとに名前を添えて並べる
 */
export function Vitals({ play, hp = play.hp }: { play: Play; hp?: number | undefined }) {
  const members = membersOf(play);
  const party = members.length > 1;
  return (
    <span className="vitals">
      {members.map((m, i) => {
        const max = maxOf(m);
        const now = i === 0 ? hp : m.hp;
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
