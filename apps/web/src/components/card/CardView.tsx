import type { Card, Kind } from '@cartagraph/core/card/types.ts';
import './card.css';

const GLYPH: Record<Kind, string> = { 力: '力', 身軽: '軽', 知恵: '知', 話術: '話', 観察: '観' };

interface Props {
  card: Card;
  /** 渡すと、出せる札（ボタン）になる */
  onPlay?: () => void;
  /** 札の上の見出し。省くと系統 */
  label?: string;
  note?: string;
  /** 選んでいる札（#201）。枠を太くして見分ける */
  chosen?: boolean;
}

/** 手札・場面の札 */
export function CardView({ card, onPlay, label, note, chosen }: Props) {
  const body = (
    <>
      <span className="card-top">
        <i>{GLYPH[card.kind]}</i>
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
