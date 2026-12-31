import type { Art } from '../credit/credit.ts';
import { Portrait } from '../face/Portrait.tsx';
import './party-bar.css';

export interface BarPerson {
  name: string;
  art?: Art | undefined;
  /** HP・MP。使わないシナリオでは空 */
  vitals: string[];
  /** 二手に分かれて、その場にいない人の居場所。HP の代わりに出す（#419） */
  away?: string | undefined;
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
  const placed = people.map((p, at) => ({ ...p, at }));
  const here = placed.filter((p) => p.away === undefined);
  const gone = placed.filter((p) => p.away !== undefined);
  return (
    <div className="party-bar">
      {[...here, ...gone].map(({ name, art, vitals, away, at }) => (
        <button
          // 名前は同じでもよいので、並びの位置も添えて見分ける
          key={`${String(at)}-${name}`}
          type="button"
          className={away === undefined ? undefined : 'is-away'}
          disabled={!onWho}
          onClick={() => {
            onWho?.(at);
          }}
        >
          <Portrait art={art} />
          <span className="party-bar-text">
            <b>{name}</b>
            {(away === undefined ? vitals : [away]).map((v) => (
              <span key={v}>{v}</span>
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
