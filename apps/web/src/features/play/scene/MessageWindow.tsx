import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import { MessageText } from '../../../components/talk/MessageText.tsx';
import '../play.css';

interface Props {
  messages: Message[];
  show: (m: Message) => string;
  onDone: () => void;
  /** 窓が自分で持つと、戦闘ボードが出て窓が作り直されたときに1通目へ戻り、進めなくなる（#125） */
  at: number;
  onAt: (at: number) => void;
}

export function MessageWindow({ messages, show, onDone, at, onAt }: Props) {
  const m = messages[at];
  if (!m) return null;
  const next = () => {
    if (at + 1 < messages.length) onAt(at + 1);
    else onDone();
  };
  return (
    <div className="message-dock">
      <button type="button" className={`message is-${m.kind}`} onClick={next}>
        <MessageText kind={m.kind} text={show(m)} />
        <span className="message-next" aria-hidden="true">
          {at + 1 < messages.length ? '▼' : '■'}
        </span>
      </button>
      <div className="message-bar">
        <span className="message-count">
          {at + 1}／{messages.length}
        </span>
        <button type="button" className="secondary" onClick={onDone}>
          とばす
        </button>
      </div>
    </div>
  );
}
