import { useState } from 'react';
import { face, keyOf, nameOf, playBar, type HandProps } from './hand.tsx';

/** 案C 引き出し：ふだんは札の背だけを見せ、引き上げると手札が広がる */
export function HandDrawer({ items, onPlay }: HandProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const chosen = items.find((it) => keyOf(it) === selected);
  if (!open) {
    return (
      <div className="hand-drawer">
        <button
          type="button"
          className="drawer-bar"
          aria-expanded={false}
          onClick={() => {
            setOpen(true);
          }}
        >
          <span className="drawer-title">手札 {items.length}枚 ▲</span>
          <span className="spines">
            {items.map((it) => (
              <span
                key={keyOf(it)}
                className={`spine ${it.type === 'blank' ? 'k-blank' : `k-${it.card.kind}`}`}
              >
                {nameOf(it)}
              </span>
            ))}
          </span>
        </button>
      </div>
    );
  }
  return (
    <div className="hand-drawer tall is-open">
      <button
        type="button"
        className="drawer-bar"
        aria-expanded
        onClick={() => {
          setOpen(false);
          setSelected(undefined);
        }}
      >
        <span className="drawer-title">手札をしまう ▼</span>
      </button>
      <div className="drawer-grid">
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
        setOpen(false);
        onPlay(it);
      })}
    </div>
  );
}
