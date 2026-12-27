import { useState } from 'react';
import {
  face,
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

/** シーンで配られたカードか */
const isScene = (it: HandItem): boolean => groupOf(it) === 'このシーンのカード';

/** 新しく出てきたカードを、列の真ん中へ送る（ページは動かさない、#44） */
const centerInRail = (el: HTMLDivElement | null) => {
  const rail = el?.closest('.rail');
  if (!el || !rail) return;
  const box = el.getBoundingClientRect();
  const view = rail.getBoundingClientRect();
  rail.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
};

/**
 * 手札（#11 の案B 横にめくる）：縦長のカードを横一列に並べ、指で左右に送る。
 * カードを選ぶと持ち上がり、もう一度押すか「出す」で場に出る（#129）。カードを上へはじいても出せる。「戻す」で選ぶのをやめる。
 * ふだんはカードを低く持って物語を広く見せ、カードを選んでいる間だけ大きく広げる（#21）。
 */
export function HandScroll({ items, onPlay, lead }: HandProps) {
  const [selected, setSelected] = useState<string>();
  // 選んだときの時刻。選んだ直後の素早い2度押しでは出さない（#129）
  const [selectedAt, setSelectedAt] = useState(0);
  const chosen = items.find((it) => keyOf(it) === selected);
  // カードの顔ぶれが変わったら（シーンが進んだ・新しくカードが出てきた）、列を作り直して、シーンのカードのある左端から見せる（#44）
  const lineup = items.map(keyOf).join('|');
  const play = (it: HandItem) => {
    setSelected(undefined);
    onPlay(it);
  };
  const gesture = useHandGesture(play);

  // シーンのカード・仲間・持ち物・自分のカードは混ぜず、まとまりごとに見出しを付けて並べる（#37・#42）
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
    <div className={chosen ? 'hand-scroll tall is-choosing' : 'hand-scroll tall'}>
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
