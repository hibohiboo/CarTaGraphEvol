import { startTransition, useActionState } from 'react';
import { COMMIT, REPORT_LABEL } from '../../../config.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { draftReport } from '@cartagraph/core/report/report.ts';
import { GiveBack } from '../../../components/form/GiveBack.tsx';
import {
  HANDED,
  TO_GITHUB,
  SentStatus,
  sentOf,
  type Sent,
} from '../../../components/SentStatus.tsx';
import { newIssueUrl, postProposal } from '../../../lib/github.ts';
import { loadToken } from '../../../lib/token-store.ts';

export function ReportForm({
  play,
  trail,
  hand,
  reading,
  note,
  onNote,
  handed,
  onHand,
  onClose,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
  note: string;
  onNote: (note: string) => void;
  handed: string;
  onHand: (note: string) => void;
  onClose: () => void;
}) {
  const [sent, send, pending] = useActionState(
    async (): Promise<Sent> => {
      if (!note.trim()) return { at: 'error', message: '気づいたことを書いてください' };
      const draft = draftReport(
        play,
        hand,
        note,
        {
          url: window.location.href,
          commit: COMMIT,
          reading,
        },
        trail,
      );
      const token = loadToken();
      if (!token) {
        window.open(newIssueUrl(draft, REPORT_LABEL), '_blank', 'noopener');
        onHand(note);
        onNote('');
        return HANDED;
      }
      const result = await sentOf(postProposal(draft, token, REPORT_LABEL), '送れませんでした');
      if (result.at === 'done') {
        onNote('');
        onHand('');
      }
      return result;
    },
    { at: 'idle' },
  );

  return (
    <section className="report" aria-label="気づきを送る">
      <p className="report-lead">
        この画面で気づいたこと（おかしい・分かりにくい・こうしたい）を書く。いまのシーンと、ここまでに出したカードが添えられる。
      </p>
      <textarea
        rows={3}
        placeholder="どこが、どう気になった？"
        aria-label="気づいたこと"
        value={note}
        onChange={(e) => {
          onNote(e.target.value);
        }}
      />
      <div className="row">
        <button
          type="button"
          onClick={() => {
            startTransition(send);
          }}
          disabled={pending}
        >
          {loadToken() ? '送る' : TO_GITHUB}
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          閉じる
        </button>
      </div>
      <SentStatus sent={sent} pending={pending} />
      <GiveBack handed={handed} now={note} onBack={onNote} />
    </section>
  );
}
