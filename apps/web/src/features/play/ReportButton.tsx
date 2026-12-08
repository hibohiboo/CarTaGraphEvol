import { useState } from 'react';
import { COMMIT, REPORT_LABEL } from '../../config.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { draftReport } from '@cartagraph/core/report/report.ts';
import { newIssueUrl, postProposal } from '../../lib/github.ts';
import { loadToken } from '../../lib/token-store.ts';

type Sent =
  | { at: 'idle' | 'sending' }
  | { at: 'done'; number: number; url: string }
  | { at: 'error'; message: string };

/**
 * 気づき（#58）：遊んでいる画面から、気づいたことを状態ごと Issue にする。
 * AI は Issue の末尾の状態から同じ場面を作り直して直す（docs/process.md「気づきを直す」）。
 */
export function ReportButton({
  play,
  hand,
  reading,
}: {
  play: Play;
  hand: Card[];
  reading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<Sent>({ at: 'idle' });

  const send = () => {
    if (!note.trim()) {
      setSent({ at: 'error', message: '気づいたことを書いてください' });
      return;
    }
    const draft = draftReport(play, hand, note, {
      url: window.location.href,
      commit: COMMIT,
      reading,
    });
    const token = loadToken();
    if (!token) {
      window.open(newIssueUrl(draft, REPORT_LABEL), '_blank', 'noopener');
      setSent({
        at: 'error',
        message:
          'トークンが無いので、GitHub の画面で送ってください（「設定」で入れると、ここから送れます）',
      });
      return;
    }
    setSent({ at: 'sending' });
    postProposal(draft, token, REPORT_LABEL)
      .then((issue) => {
        setNote('');
        setSent({ at: 'done', number: issue.number, url: issue.html_url });
      })
      .catch((e: unknown) => {
        setSent({ at: 'error', message: e instanceof Error ? e.message : '送れませんでした' });
      });
  };

  if (!open) {
    return (
      <button
        type="button"
        className="secondary report-open"
        onClick={() => {
          setOpen(true);
          setSent({ at: 'idle' });
        }}
      >
        気づき
      </button>
    );
  }
  return (
    <section className="report" aria-label="気づきを送る">
      <p className="report-lead">
        この画面で気づいたこと（おかしい・分かりにくい・こうしたい）を書く。いまの場面と、ここまでに出した札が添えられる。
      </p>
      <textarea
        rows={3}
        placeholder="どこが、どう気になった？"
        aria-label="気づいたこと"
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
        }}
      />
      <div className="row">
        <button type="button" onClick={send} disabled={sent.at === 'sending'}>
          送る
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setOpen(false);
          }}
        >
          閉じる
        </button>
      </div>
      <p className="status">
        {sent.at === 'sending' ? '送っています…' : null}
        {sent.at === 'error' ? sent.message : null}
        {sent.at === 'done' ? (
          <>
            送りました：
            <a href={sent.url} target="_blank" rel="noopener noreferrer">
              #{sent.number}
            </a>
          </>
        ) : null}
      </p>
    </section>
  );
}
