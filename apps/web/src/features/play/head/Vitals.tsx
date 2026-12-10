import { maxOf, type Play } from '@cartagraph/core/game/play.ts';

/** 上の帯の HP・MP（#100）。最大は装備を入れたもの（#111）。MP の無い職業は HP だけ */
export function Vitals({ play }: { play: Play }) {
  const { hp, mp } = play;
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
