import type { ReactNode } from 'react';
import './card.css';

/** 結末カード（#211）：着いた結末の題と、依頼の題（依頼の貼り紙の上では省く）。酒場に残る */
export function EndCardView({
  end,
  title,
  note,
}: {
  end: string;
  title?: string;
  note?: ReactNode;
}) {
  return (
    <div className="card end-card">
      <span className="card-top">
        <i>結</i>
        結末カード
      </span>
      <span className="card-name">{end}</span>
      {title ? <span className="card-text">{title}</span> : null}
      {note ? <span className="card-note">{note}</span> : null}
    </div>
  );
}
