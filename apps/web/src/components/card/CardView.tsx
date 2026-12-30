import type { PlayedCard } from '@cartagraph/core/card/types.ts';
import type { ReactNode } from 'react';
import { CardTop } from './CardTop.tsx';
import type { FeatureFace } from './Marks.tsx';
import './card.css';

interface Props {
  card: PlayedCard;
  /** 省くと、押せないカードになる */
  onPlay?: () => void;
  /** 省くと、カードの種類。どちらも無ければ、見出しの行を出さない */
  label?: ReactNode;
  /** 省くと、種類のアイコン */
  mark?: string;
  /** 省いても、能力値が上がるカードは特徴として見せる */
  feature?: FeatureFace;
  note?: string;
  chosen?: boolean;
}

export function CardView({
  card,
  onPlay,
  label,
  mark,
  feature = card.up ? 'found' : undefined,
  note,
  chosen,
}: Props) {
  const color = feature ? '特徴' : card.kind;
  const body = (
    <>
      <CardTop kind={card.kind} mark={mark} feature={feature} label={label} />
      <span className="card-name">{card.name}</span>
      <span className="card-text">{card.text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </>
  );
  const className = `card k-${color ?? 'plain'}${chosen ? ' chosen' : ''}`;
  return onPlay ? (
    <button type="button" className={className} aria-pressed={chosen} onClick={onPlay}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}
