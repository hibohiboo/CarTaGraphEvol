import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import { Speaker } from './Speaker.tsx';
import { toneOf, turnsOf } from './turns.ts';
import './talk.css';

/** 下の窓の文。話の中の人が話すときだけ、アイコンと名前を付ける（#394） */
export function MessageText({ kind, text }: Pick<Message, 'kind' | 'text'>) {
  const [first, ...rest] = turnsOf([{ kind, text }], '');
  if (first?.side !== 'other') return <span className="message-text">{text}</span>;
  const { side, who } = first;
  return (
    <span className={`message-text talk-turn tone-${String(toneOf(who))}`}>
      <Speaker side={side} who={who} />
      <span>
        <span className="talk-who">{who}</span>
        {[first, ...rest]
          .flatMap((t) => t.said)
          .map((s) => (
            <span key={s.text} className="message-said">
              {s.text}
            </span>
          ))}
      </span>
    </span>
  );
}
