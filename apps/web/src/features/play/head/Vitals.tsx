import { maxOf, type Play } from '@cartagraph/core/game/play.ts';

/**
 * 上の帯の HP・MP（#100）。最大は装備を入れたもの（#111）。MP の無い職業は HP だけ。
 * hp を渡すと、その値を出す（戦闘の知らせを読んでいるあいだ、盤と合わせる。#115）
 */
export function Vitals({ play, hp = play.hp }: { play: Play; hp?: number | undefined }) {
  const { mp } = play;
  const max = maxOf(play);
  return (
    <span className="vitals">
      <span>
        HP {hp}／{max.hp}
      </span>
      {max.mp > 0 ? (
        <span>
          MP {mp}／{max.mp}
        </span>
      ) : null}
    </span>
  );
}
