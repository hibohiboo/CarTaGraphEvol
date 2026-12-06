import './card.css';

interface Props {
  top: string;
  name: string;
  text: string;
  note?: string;
  /** 省くと、選べない札になる */
  onChoose?: () => void;
}

/** 生まれ・得意・シナリオなどを選ぶ札 */
export function ChoiceCard({ top, name, text, note, onChoose }: Props) {
  return (
    <button type="button" className="card k-choice" onClick={onChoose} disabled={!onChoose}>
      <span className="card-top">{top}</span>
      <span className="card-name">{name}</span>
      <span className="card-text">{text}</span>
      {note ? <span className="card-note">{note}</span> : null}
    </button>
  );
}
