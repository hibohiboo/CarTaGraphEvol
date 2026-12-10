import { entered } from '@cartagraph/core/game/messages.ts';
import { currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { SceneText } from './SceneText.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';

/**
 * 読み終えたあとの場面。入ったばかりの場面は説明（と受け取った札）を、とどまったあとは、いまの状況を出す（#50）
 */
export function StoryScene({
  play,
  fill,
  ed,
  onReread,
}: {
  play: Play;
  fill: (t: string) => string;
  ed: TextEdits;
  onReread: () => void;
}) {
  const beat = currentBeat(play);
  const base = ['beats', play.beatId];
  const dealt = beat.deal ?? [];
  return (
    <>
      <h1>{beat.title}</h1>
      {entered(play) || !beat.situation ? (
        <>
          <div className="text">
            <SceneText base={[...base, 'text']} lines={beat.text} fill={fill} ed={ed} />
          </div>
          {dealt.length > 0 ? (
            <p className="dealt">
              受け取った札：{dealt.map((d) => `「${d.card.name}」（${d.group}）`).join('・')}
            </p>
          ) : null}
        </>
      ) : (
        <div className="situation">
          <SceneText base={[...base, 'situation']} lines={beat.situation} fill={fill} ed={ed} />
        </div>
      )}
      {play.last || play.lines.length > 0 ? (
        <button type="button" className="secondary reread" onClick={onReread}>
          読み返す
        </button>
      ) : null}
    </>
  );
}
