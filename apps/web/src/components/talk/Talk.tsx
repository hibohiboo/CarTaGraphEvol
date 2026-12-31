import { isGrower } from '@cartagraph/core/card/growth.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { LogLine } from '@cartagraph/core/game/footprint/log.ts';
import { faceArtOf } from '../face/faces.ts';
import { Speaker } from './Speaker.tsx';
import { toneOf, turnsOf } from './turns.ts';
import './talk.css';

/** GM の語りと、話の中の人の台詞と、出したカードを、会話にして並べる（#392） */
export function Talk({
  lines,
  party,
}: {
  lines: LogLine[];
  /** 先頭がリーダー */
  party: Character[];
}) {
  // 話の中で台詞があるのは、出来合いのパーティーだけ。ほかの話の人と名前が同じでも、取りちがえない
  const ours = party.filter(isGrower).map((c) => c.name);
  return (
    <div className="talk">
      {turnsOf(lines, party[0]?.name ?? '', ours).map((turn, i) => {
        const { side, who, said } = turn;
        const me = party.find((c) => c.name === who);
        const bubbles = said.map(({ put, text }, j) => (
          <p key={`${String(j)}:${text}`}>
            {put ? <b>{put}</b> : null}
            {text}
          </p>
        ));
        const key = `${String(i)}:${who}`;
        if (side === 'note') {
          return (
            <div key={key} className="talk-note">
              {bubbles}
            </div>
          );
        }
        return (
          <div key={key} className={`talk-turn is-${side} tone-${String(toneOf(who))}`}>
            <Speaker turn={turn} me={me && faceArtOf(me)} />
            <div className="talk-said">
              <span className="talk-who">{who}</span>
              {bubbles}
            </div>
          </div>
        );
      })}
    </div>
  );
}
