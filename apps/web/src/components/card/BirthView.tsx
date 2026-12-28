import type { Birth } from '@cartagraph/core/card/types.ts';
import './card.css';

/** 手札には入らないので、種類の代わりに「生まれ」と書く */
export function BirthView({
  birth,
  chosen,
  onPick,
}: {
  birth: Birth;
  chosen?: boolean;
  /** 省くと、押せないカードになる */
  onPick?: () => void;
}) {
  const body = (
    <>
      <span className="card-top">
        <i>家</i>
        生まれ
      </span>
      <span className="card-name">{birth.name}</span>
      <span className="card-text">{birth.text}</span>
      <span className="card-note">{birth.topics.join('・')}の判定に＋1</span>
    </>
  );
  return onPick ? (
    <button
      type="button"
      className={`card birth${chosen ? ' chosen' : ''}`}
      aria-pressed={chosen}
      onClick={onPick}
    >
      {body}
    </button>
  ) : (
    <div className="card birth">{body}</div>
  );
}
