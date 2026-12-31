import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import { Speaker } from './Speaker.tsx';
import { toneOf, turnIn } from './turns.ts';
import './talk.css';

/** 下の窓の文。話の中の人が話すときだけ、アイコンと名前を付ける（#394） */
export function MessageText({ kind, text }: Pick<Message, 'kind' | 'text'>) {
  const { side, who, look, said } = turnIn({ kind, text });
  if (side !== 'other') return <span className="message-text">{text}</span>;
  return (
    <span className={`message-text talk-turn tone-${String(toneOf(who))}`}>
      <Speaker side={side} who={who} {...(look ? { look } : {})} />
      <span>
        <span className="talk-who">{who}</span>
        <br />
        {said[0]?.text}
      </span>
    </span>
  );
}
