import { Fragment, useState } from 'react';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { TrailDetail } from './TrailDetail.tsx';
import { TrailStop } from './TrailStop.tsx';
import './trail.css';

/** 1段に並べる場所の数。どの幅でも同じにし、道の曲がるところを決めておく */
const WIDTH = 3;

/** すごろくのように、段ごとに向きを変えて並べる。row は段、column は左からの位置（どちらも1から） */
function placeOf(i: number) {
  const row = Math.floor(i / WIDTH);
  const step = i % WIDTH;
  const back = row % 2 === 1;
  return {
    row: row * 2 + 1,
    column: (back ? WIDTH - 1 - step : step) + 1,
    next: step === WIDTH - 1 ? 'down' : back ? 'left' : 'right',
  };
}

/** 開いた中身が、下に持つ手札の裏に隠れないように、見えるところまで送る（余白は trail.css） */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });

/**
 * 旅路ボード（#106・#213）：通ったシーンが場所のカードになり、道のように順につながる。出したカードは、その場所のそばに残る。
 * 場所を押すと、そこで起きたことが段の下に開く。here なら、いちばん新しい場所に駒を置く。debug はデバッグモード（#165）
 */
export function Trail({
  trail,
  here,
  debug,
}: {
  trail: TrailScene[];
  here?: boolean;
  debug?: boolean;
}) {
  const [open, setOpen] = useState<number>();
  const last = trail.length - 1;
  return (
    <ol className="trail">
      {trail.map((s, i) => {
        const { row, column, next } = placeOf(i);
        return (
          <Fragment key={`${String(i)}:${s.beatId}`}>
            <li
              className={i === last ? 'trail-stop' : `trail-stop to-${next}`}
              style={{ gridRow: row, gridColumn: column }}
            >
              <TrailStop
                scene={s}
                here={Boolean(here) && i === last}
                open={open === i}
                onOpen={() => {
                  setOpen(open === i ? undefined : i);
                }}
              />
            </li>
            {open === i ? (
              <li ref={reveal} className="trail-detail" style={{ gridRow: row + 1 }}>
                <TrailDetail scene={s} debug={debug} />
              </li>
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  );
}
