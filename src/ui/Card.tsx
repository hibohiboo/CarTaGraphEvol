import type { Card, Kind } from '../card/types.ts';

const GLYPH: Record<Kind, string> = { 力: '力', 身軽: '軽', 知恵: '知', 話術: '話', 観察: '観' };

interface CardProps {
  card: Card;
  /** 渡すと、出せる札（ボタン）になる */
  onPlay?: () => void;
  /** 札の上の見出し。省くと系統 */
  label?: string;
  disabled?: boolean;
  note?: string;
}

/** 手札・場面の札 */
export function CardView({ card, onPlay, label, disabled, note }: CardProps) {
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
  const className = `card k-${card.kind}`;
  return onPlay ? (
    <button type="button" className={className} onClick={onPlay} disabled={disabled}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}

interface ChoiceProps {
  top: string;
  name: string;
  text: string;
  note?: string;
  /** 省くと、選べない札になる */
  onChoose?: () => void;
}

/** 生まれ・得意・シナリオなどを選ぶ札 */
export function ChoiceCard({ top, name, text, note, onChoose }: ChoiceProps) {
  return (
    <button type="button" className="card k-choice" onClick={onChoose} disabled={!onChoose}>
      <span className="card-top">{top}</span>
      <span className="card-name">{name}</span>
      <span className="card-text">{text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </button>
  );
}
