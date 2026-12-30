import { useState } from 'react';
import {
  cardFace,
  keyOf,
  playBar,
  type HandItem,
  type HandProps,
  groupOf,
  HAND_GROUPS,
} from './hand.tsx';
import { pressAction } from './press.ts';
import { SWIPE_DISTANCE } from './swipe.ts';
import { useHandGesture } from './useHandGesture.ts';

const isSceneCard = (it: HandItem): boolean => groupOf(it) === 'このシーンの行動';

/** ページは動かさずに、列だけを送る（#44） */
const centerInRail = (el: HTMLDivElement | null) => {
  const rail = el?.closest('.rail');
  if (!el || !rail) return;
  const box = el.getBoundingClientRect();
  const view = rail.getBoundingClientRect();
  rail.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
};

/** もう一度押しても出せる（#129）。ふだんはカードを低く持って、物語を広く見せる（#21） */
export function HandScroll({ items, onPlay, lead, wide = false, isQuick }: HandProps) {
  const [selected, setSelected] = useState<string>();
  // 選んだ直後の素早い2度押しでは出さない（#129）
  const [selectedAt, setSelectedAt] = useState(0);
  const chosen = items.find((it) => keyOf(it) === selected);
  // カードの顔ぶれが変わったら、列を作り直して、行動カードのある左端から見せる（#44）
  const lineup = items.map(keyOf).join('|');
  const play = (it: HandItem) => {
    setSelected(undefined);
    onPlay(it);
  };
  const gesture = useHandGesture(play);

  const groups = HAND_GROUPS.map((label) => ({
    label,
    items: items.filter((it) => groupOf(it) === label),
  })).filter((g) => g.items.length > 0);

  const slot = (it: HandItem) => {
    const k = keyOf(it);
    const on = k === selected;
    const lift = gesture.liftAt(k);
    const ready = lift <= -SWIPE_DISTANCE;
    // カードの列の上は狭いので、浮かせるのは少しだけにし、出せる所まで来たら縁で知らせる
    return (
      <div
        key={k}
        className={`slot${isSceneCard(it) ? ' is-scene' : ''}${on ? ' is-selected' : ''}${lift ? ' is-dragging' : ''}${ready ? ' is-ready' : ''}`}
        style={lift ? { transform: `translateY(${String(Math.max(lift, -18))}px)` } : undefined}
        data-hand-key={k}
        ref={it.type === 'card' && it.fresh ? centerInRail : undefined}
        {...gesture.handlers(it, k)}
      >
        {cardFace(it, () => {
          if (isQuick?.(it)) {
            play(it);
            return;
          }
          const action = pressAction(on, performance.now() - selectedAt);
          if (action === 'play') play(it);
          if (action !== 'select') return;
          setSelectedAt(performance.now());
          setSelected(k);
          // 広げたあとで、選んだカードを真ん中へ送る
          requestAnimationFrame(() => {
            document
              .querySelector(`[data-hand-key="${k}"]`)
              ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
          });
        })}
      </div>
    );
  };

  return (
    <div className={chosen || wide ? 'hand-scroll tall is-choosing' : 'hand-scroll tall'}>
      <div className="hand-row">
        {lead ? <div className="hand-lead">{lead}</div> : null}
        <div className="rail" key={lineup}>
          {groups.map((g) => (
            <div key={g.label} className="rail-group">
              <span className="rail-label">{g.label}</span>
              <div className="rail-cards">{g.items.map(slot)}</div>
            </div>
          ))}
        </div>
      </div>
      {playBar(chosen, play, () => {
        setSelected(undefined);
      })}
    </div>
  );
}
