import type { Play } from '@cartagraph/core/game/play.ts';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { Outcome } from './Outcome.tsx';
import { SceneText } from './SceneText.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';

/** 文を直しているときの場面（#29）。応え・場面の説明・いまの状況を全部並べて、どれでも直せるようにする */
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
  const base = ['beats', play.beatId];
  return (
    <>
      {play.last ? (
        <Outcome last={play.last}>
          <SceneText
            base={play.last.at && [...play.last.at, 'text']}
            lines={play.last.outcome.text}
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
          <p className="situation-label">いまの状況</p>
          <div className="situation">
            <SceneText base={[...base, 'situation']} lines={beat.situation} fill={fill} ed={ed} />
          </div>
        </>
      ) : null}
    </>
  );
}
