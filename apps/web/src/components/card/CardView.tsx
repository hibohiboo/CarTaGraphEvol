import type { Card, Kind } from '@cartagraph/core/card/types.ts';
import type { ReactNode } from 'react';
import './card.css';

const GLYPH: Record<Kind, string> = {
  力わざ: '力',
  身のこなし: '身',
  知恵: '知',
  話術: '話',
  観察: '観',
};

interface Props {
  card: Card;
  /** 省くと、押せないカードになる */
  onPlay?: () => void;
  /** 省くと、カードの種類 */
  label?: ReactNode;
  /** 省くと、種類の印 */
  mark?: string;
  note?: string;
  chosen?: boolean;
}

export function CardView({ card, onPlay, label, mark, note, chosen }: Props) {
  const body = (
    <>
      <span className="card-top">
        <i>{mark ?? GLYPH[card.kind]}</i>
        {label ?? card.kind}
      </span>
      <span className="card-name">{card.name}</span>
      <span className="card-text">{card.text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </>
  );
  const className = `card k-${card.kind}${chosen ? ' chosen' : ''}`;
  return onPlay ? (
    <button type="button" className={className} aria-pressed={chosen} onClick={onPlay}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
