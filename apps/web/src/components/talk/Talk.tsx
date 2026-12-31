import type { Character } from '@cartagraph/core/card/types.ts';
import type { LogLine } from '@cartagraph/core/game/footprint/log.ts';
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
  party: Pick<Character, 'name' | 'face'>[];
}) {
  return (
    <div className="talk">
      {turnsOf(lines, party[0]?.name ?? '').map(({ side, who, look, said }, i) => {
        const face = party.find((c) => c.name === who)?.face;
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
            <Speaker
              side={side}
              who={who}
              {...(look ? { look } : {})}
              {...(face ? { face } : {})}
            />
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
