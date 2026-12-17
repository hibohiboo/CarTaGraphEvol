import './card.css';

interface Props {
  top: string;
  name: string;
  text: string;
  note?: string;
  /** 省くと、選べない札になる */
  onChoose?: () => void;
  /** いま選んでいる札（いま使っている冒険者など。#139）。印を付け、押しても何もしない */
  current?: boolean;
}

/** 生まれ・職業・シナリオなどを選ぶ札 */
export function ChoiceCard({ top, name, text, note, onChoose, current = false }: Props) {
  const face = (
    <>
      <span className="card-top">{top}</span>
      <span className="card-name">{name}</span>
      <span className="card-text">{text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </>
  );
  return current ? (
    <button type="button" className="card k-choice current" aria-current="true">
      {face}
    </button>
  ) : (
    <button type="button" className="card k-choice" onClick={onChoose} disabled={!onChoose}>
      {face}
    </button>
  );
}
