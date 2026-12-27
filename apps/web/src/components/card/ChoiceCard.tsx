import type { ReactNode } from 'react';
import './card.css';

interface Props {
  top?: string;
  name: string;
  text?: string;
  note?: ReactNode;
  /** 省くと、選べないカードになる */
  onChoose?: () => void;
  /** 選んでいるカード（パーティーに入っている冒険者など。#139・#147）。枠を太くして見分ける。押せば onChoose */
  chosen?: boolean;
  /** 上の段に添える小さなアイコンの絵（依頼の種別など。#185） */
  icon?: string;
  /** 名前の上に置く絵（冒険者の顔、宿帳・掲示板のアイコン。#193） */
  picture?: ReactNode;
  /** 押して読めるが、いまは受けられないカード（off：人数が合わない、soon：準備中。#185） */
  tone?: 'off' | 'soon';
}

/** これより長い題は、文字を小さくする */
const LONG_NAME = 7;

/** 生まれ・職業・シナリオなどを選ぶカード */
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
      <span className={name.length > LONG_NAME ? 'card-name long' : 'card-name'}>{name}</span>
      {text ? <span className="card-text">{text}</span> : null}
      {note ? <span className="card-note">{note}</span> : null}
    </button>
  );
}
