import type { Face } from '@cartagraph/core/card/types.ts';
import { Portrait } from '../face/Portrait.tsx';
import './party-bar.css';

export interface BarPerson {
  name: string;
  face?: Face | undefined;
  /** HP・MP。使わないシナリオでは空 */
  vitals: string[];
}

/** 冒険のあいだ、画面のいちばん下にいつも並べる（#385） */
export function PartyBar({
  people,
  onWho,
}: {
  /** 先頭がリーダー */
  people: BarPerson[];
  /** 冒険者証を開けないあいだは省く */
  onWho?: ((at: number) => void) | undefined;
}) {
  return (
    <div className="party-bar">
      {people.map(({ name, face, vitals }, at) => (
        <button
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          key={`${String(at)}-${name}`}
          type="button"
          disabled={!onWho}
          onClick={() => {
            onWho?.(at);
          }}
        >
          <Portrait face={face} />
          <span className="party-bar-text">
            <b>{name}</b>
            {vitals.map((v) => (
              <span key={v}>{v}</span>
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
