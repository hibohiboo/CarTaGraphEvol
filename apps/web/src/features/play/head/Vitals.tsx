import type { Play } from '@cartagraph/core/game/play.ts';

/** 上の帯の HP・MP（#100）。MP の無い職業は HP だけ */
export function Vitals({ play }: { play: Play }) {
  const { hp, mp, stats } = play;
  return (
    <span className="vitals">
      <span>
        HP {hp}／{stats.hp}
      </span>
      {stats.mp > 0 ? (
        <span>
          MP {mp}／{stats.mp}
        </span>
      ) : null}
    </span>
  );
}
