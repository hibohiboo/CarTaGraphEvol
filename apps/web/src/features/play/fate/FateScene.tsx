import { trialOf } from '@cartagraph/core/game/play.ts';
import { fateOf, nextPendingFate } from '@cartagraph/core/game/party/fate.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { faceArtOf } from '../../../components/face/faces.ts';
import { Portrait } from '../../../components/face/Portrait.tsx';
import './fate.css';

export function FateScene({ play }: { play: Play }) {
  const members = play.party;
  const who = members[nextPendingFate(members) ?? -1];
  if (!who) return null;
  const { minus, bonus, needs } = fateOf(who);
  const failed = trialOf(play)?.failed;
  const dice = bonus > 0 ? `2d6＋${String(bonus)}` : '2d6';
  return (
    <section className="fate">
      <h1>生死判定</h1>
      <Portrait art={faceArtOf(who.character)} />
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
