import { useRef, useState, type PointerEvent } from 'react';
import {
  face,
  keyOf,
  playBar,
  type HandItem,
  type HandProps,
  groupOf,
  HAND_GROUPS,
} from './hand.tsx';
import { isSwipeUp, liftOf, SWIPE_DISTANCE } from './swipe.ts';

/** 場面で配られた札か */
const isScene = (it: HandItem): boolean => groupOf(it) === 'この場面の札';

/** 新しく出てきた札を、列の真ん中へ送る（ページは動かさない、#44） */
const centerInRail = (el: HTMLDivElement | null) => {
  const rail = el?.closest('.rail');
  if (!el || !rail) return;
  const box = el.getBoundingClientRect();
  const view = rail.getBoundingClientRect();
  rail.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
};

interface Drag {
  key: string;
  id: number;
  x: number;
  y: number;
  lift: number;
}

/**
 * 手札（#11 の案B 横にめくる）：縦長の札を横一列に並べ、指で左右に送る。
 * 札を選ぶと持ち上がり、「出す」で場に出る。札を上へはじいても出せる。
 * ふだんは札を低く持って物語を広く見せ、札を選んでいる間だけ大きく広げる（#21）。
 */
export function HandScroll({ items, onPlay }: HandProps) {
  const [selected, setSelected] = useState<string>();
  const [drag, setDrag] = useState<Drag>();
  // はじいた後に続けて届くクリックで、札を選び直さない
  const swiped = useRef(false);
  const chosen = items.find((it) => keyOf(it) === selected);
  // 札の顔ぶれが変わったら（場面が進んだ・新しく札が出てきた）、列を作り直して、場面の札のある左端から見せる（#44）
  const lineup = items.map(keyOf).join('|');
  const play = (it: HandItem) => {
    setSelected(undefined);
    onPlay(it);
  };

  const gesture = (it: HandItem, k: string) => {
    if (it.type === 'card' && it.disabled) return {};
    const end = (e: PointerEvent<HTMLDivElement>, cancel: boolean) => {
      if (drag?.id !== e.pointerId) return;
      setDrag(undefined);
      if (!cancel && isSwipeUp(e.clientX - drag.x, e.clientY - drag.y)) {
        swiped.current = true;
        play(it);
      }
    };
    return {
      onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
        swiped.current = false;
        setDrag({ key: k, id: e.pointerId, x: e.clientX, y: e.clientY, lift: 0 });
      },
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        if (drag?.id !== e.pointerId) return;
        const lift = liftOf(e.clientX - drag.x, e.clientY - drag.y);
        // 上へ動かし始めたら、指が札の外へ出ても追えるようにつかむ
        if (lift < -8 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setDrag({ ...drag, lift });
      },
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
        end(e, false);
      },
      onPointerCancel: (e: PointerEvent<HTMLDivElement>) => {
        end(e, true);
      },
    };
  };

  // 場面の札・仲間・持ち物・自分の札は混ぜず、まとまりごとに見出しを付けて並べる（#37・#42）
  const groups = HAND_GROUPS.map((label) => ({
    label,
    items: items.filter((it) => groupOf(it) === label),
  })).filter((g) => g.items.length > 0);

  const slot = (it: HandItem) => {
    const k = keyOf(it);
    const on = k === selected;
    const lift = drag?.key === k ? drag.lift : 0;
    const ready = lift <= -SWIPE_DISTANCE;
    // 札の列の上は狭いので、浮かせるのは少しだけにし、出せる所まで来たら縁で知らせる
    return (
      <div
        key={k}
        className={`slot${isScene(it) ? ' is-scene' : ''}${on ? ' is-selected' : ''}${lift ? ' is-dragging' : ''}${ready ? ' is-ready' : ''}`}
        style={lift ? { transform: `translateY(${String(Math.max(lift, -18))}px)` } : undefined}
        data-hand-key={k}
        ref={it.type === 'card' && it.fresh ? centerInRail : undefined}
        {...gesture(it, k)}
        onClickCapture={(e) => {
          if (!swiped.current) return;
          swiped.current = false;
          e.stopPropagation();
        }}
      >
        {face(it, () => {
          setSelected(on ? undefined : k);
          // 広げたあとで、選んだ札を真ん中へ送る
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
    <div className={chosen ? 'hand-scroll tall is-choosing' : 'hand-scroll tall'}>
      <div className="rail" key={lineup}>
        {groups.map((g) => (
          <div key={g.label} className="rail-group">
            <span className="rail-label">{g.label}</span>
            <div className="rail-cards">{g.items.map(slot)}</div>
          </div>
        ))}
      </div>
      {playBar(chosen, play)}
    </div>
  );
}
