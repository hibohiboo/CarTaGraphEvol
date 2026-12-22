import { useState } from 'react';
import {
  face,
  keyOf,
  playBar,
  type AnyItem,
  type HandProps,
  groupOf,
  HAND_GROUPS,
} from './hand.tsx';
import { pressAction } from './press.ts';
import { SWIPE_DISTANCE } from './swipe.ts';
import { useHandGesture } from './useHandGesture.ts';

/** 場面で配られた札か */
const isScene = (it: AnyItem): boolean => groupOf(it) === 'この場面の札';

/** 新しく出てきた札を、列の真ん中へ送る（ページは動かさない、#44） */
const centerInRail = (el: HTMLDivElement | null) => {
  const rail = el?.closest('.rail');
  if (!el || !rail) return;
  const box = el.getBoundingClientRect();
  const view = rail.getBoundingClientRect();
  rail.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
};

/**
 * 手札（#11 の案B 横にめくる）：縦長の札を横一列に並べ、指で左右に送る。
 * 札を選ぶと持ち上がり、もう一度押すか「出す」で場に出る（#129）。札を上へはじいても出せる。「戻す」で選ぶのをやめる。
 * 行き先の札（酒場。#195）は見出しを付けず、アイコンを見せて、画面の幅に並べる。
 * ふだんは札を低く持って物語を広く見せ、札を選んでいる間だけ大きく広げる（#21）。
 */
export function HandScroll<T extends AnyItem>({ items, onPlay, low = true }: HandProps<T>) {
  const [selected, setSelected] = useState<string>();
  // 選んだときの時刻。選んだ直後の素早い2度押しでは出さない（#129）
  const [selectedAt, setSelectedAt] = useState(0);
  const chosen = items.find((it) => keyOf(it) === selected);
  // 札の顔ぶれが変わったら（場面が進んだ・新しく札が出てきた）、列を作り直して、場面の札のある左端から見せる（#44）
  const lineup = items.map(keyOf).join('|');
  const play = (it: T) => {
    setSelected(undefined);
    onPlay(it);
  };
  const gesture = useHandGesture(play);

  // 場面の札・仲間・持ち物・自分の札は混ぜず、まとまりごとに見出しを付けて並べる（#37・#42）
  const groups = HAND_GROUPS.map((label) => ({
    label,
    items: items.filter((it) => groupOf(it) === label),
  })).filter((g) => g.items.length > 0);

  const slot = (it: T) => {
    const k = keyOf(it);
    const on = k === selected;
    const lift = gesture.liftAt(k);
    const ready = lift <= -SWIPE_DISTANCE;
    // 札の列の上は狭いので、浮かせるのは少しだけにし、出せる所まで来たら縁で知らせる
    return (
      <div
        key={k}
        className={`slot${isScene(it) ? ' is-scene' : ''}${on ? ' is-selected' : ''}${lift ? ' is-dragging' : ''}${ready ? ' is-ready' : ''}`}
        style={lift ? { transform: `translateY(${String(Math.max(lift, -18))}px)` } : undefined}
        data-hand-key={k}
        ref={it.type === 'card' && it.fresh ? centerInRail : undefined}
        {...gesture.handlers(it, k)}
      >
        {face(it, () => {
          const action = pressAction(on, performance.now() - selectedAt);
          if (action === 'play') play(it);
          if (action !== 'select') return;
          setSelectedAt(performance.now());
          setSelected(k);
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

  const places = items.every((it) => it.type === 'place');
  const marks = [
    chosen ? 'is-choosing' : '',
    low && !chosen ? 'is-low' : '',
    places ? 'is-places' : '',
  ];
  return (
    <div className={['hand-scroll tall', ...marks.filter(Boolean)].join(' ')}>
      <div className="rail" key={lineup}>
        {groups.map((g) => (
          <div key={g.label} className="rail-group">
            {places ? null : <span className="rail-label">{g.label}</span>}
            <div className="rail-cards">{g.items.map(slot)}</div>
          </div>
        ))}
      </div>
      {playBar(chosen, play, () => {
        setSelected(undefined);
      })}
    </div>
  );
}
