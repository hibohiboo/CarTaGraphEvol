import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { ReportForm } from './ReportForm.tsx';

/**
 * 気づき（#58）：遊んでいる画面から、気づいたことを状態ごと Issue にする。
 * AI は Issue の末尾の状態から同じシーンを作り直して直す（docs/process.md「気づきを直す」）。
 * 開くのはメニューの「気づき」から（#141）。閉じているあいだは何も出さない。
 * 書きかけの文は、閉じても残す（閉じても、この部品は残るので）。送った結果は、開き直すと消える（ReportForm ごと作り直す）。
 */
export function ReportPanel({
  open,
  play,
  trail,
  hand,
  reading,
  onClose,
}: {
  open: boolean;
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
  onClose: () => void;
}) {
  const [note, setNote] = useState('');
  if (!open) return null;
  return (
    <ReportForm
      play={play}
      trail={trail}
      hand={hand}
      reading={reading}
      note={note}
      onNote={setNote}
      onClose={onClose}
    />
  );
}
