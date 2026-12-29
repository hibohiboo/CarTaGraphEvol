import { Fragment, useState } from 'react';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { TrailDetail } from './TrailDetail.tsx';
import { TrailStop } from './TrailStop.tsx';
import './trail.css';

/** どの幅でも同じにし、道の曲がるところを決めておく */
const STOPS_PER_ROW = 3;

/** すごろくのように、段ごとに向きを変える */
function placeOf(i: number) {
  const row = Math.floor(i / STOPS_PER_ROW);
  const step = i % STOPS_PER_ROW;
  const back = row % 2 === 1;
  return {
    row: row * 2 + 1,
    column: (back ? STOPS_PER_ROW - 1 - step : step) + 1,
    next: step === STOPS_PER_ROW - 1 ? 'down' : back ? 'left' : 'right',
  };
}

/** 開いた中身が、下に持つ手札の裏に隠れないようにする（余白は trail.css） */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });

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
