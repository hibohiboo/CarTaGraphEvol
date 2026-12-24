import { fateOf, pendingOf } from '@cartagraph/core/game/fate/fate.ts';
import { membersOf } from '@cartagraph/core/game/members.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import './fate.css';

/** 生死判定（#209）：だれが、いくつ以上を出せば助かるか。失敗したあとは、その出目も見せる */
export function FateScene({ play }: { play: Play }) {
  const members = membersOf(play);
  const who = members[pendingOf(members) ?? -1];
  if (!who) return null;
  const { minus, bonus, needs } = fateOf(who);
  const failed = play.trial?.failed;
  const dice = bonus > 0 ? `2d6＋${String(bonus)}` : '2d6';
  return (
    <section className="fate">
      <h1>生死判定</h1>
      <Portrait face={who.character.face} />
      <p className="fate-who">{who.character.name}</p>
      <p className="fate-needs">
        <span>{dice} で</span> <b>{needs}</b> <span>以上なら助かる</span>
      </p>
      <p className="fate-why">倒れたときの HP：{minus > 0 ? `−${String(minus)}` : '0'}</p>
      {failed ? (
        <p className="fate-failed">
          {bonus > 0 ? '合計' : '出目'}は {failed[0] + failed[1] + bonus}。届かなかった。
        </p>
      ) : null}
    </section>
  );
}
