import type { Message } from '@cartagraph/core/game/messages.ts';
import '../play.css';

interface Props {
  messages: Message[];
  /** 文を、直しと名前の置き換えを当てて見せる */
  show: (m: Message) => string;
  onDone: () => void;
  /**
   * いま何通目を読んでいるか（0 から）。窓の外（usePlay）が持つ。戦闘ボードを、読んだところに合わせるのに使う（#115）。
   * 窓が自分で持つと、ボードが出て窓が作り直されたときに 1 通目へ戻り、進めなくなる（#125）
   */
  at: number;
  onAt: (at: number) => void;
}

/**
 * メッセージの窓（#50）。結果やシーンの描写を、一文ずつタップで送って読む。
 * 読み終えると onDone で、状況と手札に戻る。
 */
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
        <span className="message-text">{show(m)}</span>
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
