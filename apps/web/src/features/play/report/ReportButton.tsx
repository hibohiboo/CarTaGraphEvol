import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { ReportForm } from './ReportForm.tsx';

/**
 * 気づき（#58）：遊んでいる画面から、気づいたことを状態ごと Issue にする。
 * AI は Issue の末尾の状態から同じ場面を作り直して直す（docs/process.md「気づきを直す」）。
 * 書きかけの文は、閉じても残す。送った結果は、開き直すと消える（ReportForm ごと作り直す）。
 */
export function ReportButton({
  play,
  trail,
  hand,
  reading,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  if (!open) {
    return (
      <button
        type="button"
        className="secondary report-open"
        onClick={() => {
          setOpen(true);
        }}
      >
        気づき
      </button>
    );
  }
  return (
    <ReportForm
      play={play}
      trail={trail}
      hand={hand}
      reading={reading}
      note={note}
      onNote={setNote}
      onClose={() => {
        setOpen(false);
      }}
    />
  );
}
