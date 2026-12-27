import { startTransition, useActionState } from 'react';
import { COMMIT, REPORT_LABEL } from '../../../config.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/trail.ts';
import { draftReport } from '@cartagraph/core/report/report.ts';
import { SentStatus, sentOf, type Sent } from '../../../components/SentStatus.tsx';
import { newIssueUrl, postProposal } from '../../../lib/github.ts';
import { loadToken } from '../../../lib/token-store.ts';

/** 気づきを書いて送るところ（#58） */
export function ReportForm({
  play,
  trail,
  hand,
  reading,
  note,
  onNote,
  onClose,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  reading: boolean;
  note: string;
  onNote: (note: string) => void;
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
        return {
          at: 'error',
          message:
            'トークンが無いので、GitHub の画面で送ってください（「設定」で入れると、ここから送れます）',
        };
      }
      const result = await sentOf(postProposal(draft, token, REPORT_LABEL), '送れませんでした');
      if (result.at === 'done') onNote('');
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
          送る
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          閉じる
        </button>
      </div>
      <SentStatus sent={sent} pending={pending} />
    </section>
  );
}
