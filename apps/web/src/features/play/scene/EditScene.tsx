import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { Outcome } from './Outcome.tsx';
import { SceneText } from './SceneText.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';

export function EditScene({
  play,
  fill,
  ed,
}: {
  play: Play;
  fill: (t: string) => string;
  ed: TextEdits;
}) {
  const beat = currentBeat(play);
  const last = lastOf(play);
  const base = ['beats', play.beatId];
  return (
    <>
      {last ? (
        <Outcome last={last}>
          <SceneText
            base={last.at && [...last.at, 'text']}
            lines={last.outcome.text}
            fill={fill}
            ed={ed}
          />
        </Outcome>
      ) : null}
      <h1>{beat.title}</h1>
      <div className="text">
        <SceneText base={[...base, 'text']} lines={beat.text} fill={fill} ed={ed} />
      </div>
      {beat.situation ? (
        <>
          <p className="situation-label">状況</p>
          <div className="situation">
            <SceneText base={[...base, 'situation']} lines={beat.situation} fill={fill} ed={ed} />
          </div>
        </>
      ) : null}
    </>
  );
}
