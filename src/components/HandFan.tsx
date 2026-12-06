import { useState } from 'react';
import { face, keyOf, playBar, type HandProps } from './hand.tsx';

/** 案A 扇：縦長の札を少しずつ重ねて扇に持つ。選んだ札は持ち上がる */
export function HandFan({ items, onPlay }: HandProps) {
  const [selected, setSelected] = useState<string>();
  const chosen = items.find((it) => keyOf(it) === selected);
  const mid = (items.length - 1) / 2;
  // 枚数が増えても画面に収まるよう、間隔を詰める
  const step = Math.min(2.6, 13 / Math.max(items.length - 1, 1));
  return (
    <div className="hand-fan tall">
      <div className="fan">
        {items.map((it, i) => {
          const k = keyOf(it);
          const d = i - mid;
          const on = k === selected;
          const transform = on
            ? `translate(${String(d * step)}rem, -1.6rem) scale(1.12)`
            : `translate(${String(d * step)}rem, ${String(d * d * 0.18)}rem) rotate(${String(d * 6)}deg)`;
          return (
            <div
              key={k}
              className={on ? 'slot is-selected' : 'slot'}
              style={{ transform, zIndex: on ? 99 : i }}
            >
              {face(it, () => {
                setSelected(on ? undefined : k);
              })}
            </div>
          );
        })}
      </div>
      {playBar(chosen, (it) => {
        setSelected(undefined);
        onPlay(it);
      })}
    </div>
  );
}
