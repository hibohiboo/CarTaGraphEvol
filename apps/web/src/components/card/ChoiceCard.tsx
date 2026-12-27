import type { ReactNode } from 'react';
import './card.css';

interface Props {
  top?: string;
  name: string;
  text?: string;
  note?: ReactNode;
  /** 省くと、選べないカードになる */
  onChoose?: () => void;
  chosen?: boolean;
  icon?: string;
  picture?: ReactNode;
  /** off は人数が合わない、soon は準備中 */
  tone?: 'off' | 'soon';
}

const SHRINK_OVER = 7;

export function ChoiceCard({
  top,
  name,
  text,
  note,
  onChoose,
  chosen,
  icon,
  picture,
  tone,
}: Props) {
  const marks = [chosen ? 'chosen' : '', tone ?? ''].filter(Boolean);
  return (
    <button
      type="button"
      className={['card k-choice', ...marks].join(' ')}
      aria-pressed={chosen}
      onClick={onChoose}
      disabled={!onChoose}
    >
      {top ? (
        <span className="card-top">
          {icon ? <img className="card-icon" src={icon} alt="" aria-hidden /> : null}
          {top}
        </span>
      ) : null}
      {picture ? <span className="card-picture">{picture}</span> : null}
      <span className={name.length > SHRINK_OVER ? 'card-name long' : 'card-name'}>{name}</span>
      {text ? <span className="card-text">{text}</span> : null}
      {note ? <span className="card-note">{note}</span> : null}
    </button>
  );
}
