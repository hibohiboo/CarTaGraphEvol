import './card.css';

interface Props {
  top: string;
  name: string;
  text: string;
  note?: string;
  /** 省くと、選べない札になる */
  onChoose?: () => void;
  /** 選んでいる札（パーティーに入っている冒険者など。#139・#147）。枠を太くして見分ける。押せば onChoose */
  chosen?: boolean;
  /** 上の段に添える小さなアイコンの絵（依頼の種別など。#185） */
  icon?: string;
}

/** 生まれ・職業・シナリオなどを選ぶ札 */
export function ChoiceCard({ top, name, text, note, onChoose, chosen, icon }: Props) {
  return (
    <button
      type="button"
      className={chosen ? 'card k-choice chosen' : 'card k-choice'}
      aria-pressed={chosen}
      onClick={onChoose}
      disabled={!onChoose}
    >
      <span className="card-top">
        {icon ? <img className="card-icon" src={icon} alt="" aria-hidden /> : null}
        {top}
      </span>
      <span className="card-name">{name}</span>
      <span className="card-text">{text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </button>
  );
}
