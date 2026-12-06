import { useState } from 'react';
import { face, keyOf, playBar, type HandProps } from './hand.tsx';

/** 案B 横にめくる：縦長の札を横一列に並べ、指で左右に送る。選んだ札は持ち上がる */
export function HandScroll({ items, onPlay }: HandProps) {
  const [selected, setSelected] = useState<string>();
  const chosen = items.find((it) => keyOf(it) === selected);
  return (
    <div className="hand-scroll tall">
      <div className="rail">
        {items.map((it) => {
          const k = keyOf(it);
          const on = k === selected;
          return (
            <div key={k} className={on ? 'slot is-selected' : 'slot'}>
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
