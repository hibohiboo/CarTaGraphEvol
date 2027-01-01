import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { ReportForm } from './ReportForm.tsx';

/** 書きかけの文と、GitHub の画面に渡した文は、閉じても残す。送った結果は、開き直すと消える（ReportForm ごと作り直す） */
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
  const [handed, setHanded] = useState('');
  if (!open) return null;
  return (
    <ReportForm
      play={play}
      trail={trail}
      hand={hand}
      reading={reading}
      note={note}
      onNote={setNote}
      handed={handed}
      onHand={setHanded}
      onClose={onClose}
    />
  );
}
