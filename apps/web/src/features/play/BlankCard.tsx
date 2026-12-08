import { useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { draftProposal } from '@cartagraph/core/proposal/draft.ts';
import { newIssueUrl, postProposal } from '../../lib/github.ts';
import { loadToken } from '../../lib/token-store.ts';

type Sent =
  | { at: 'idle' | 'sending' }
  | { at: 'done'; number: number; url: string }
  | { at: 'error'; message: string };

/** 白紙の札：手札に無いことを書いて出すと、提案になる。open なら開いた形で出す */
export function BlankCard({ play, hand, open }: { play: Play; hand: Card[]; open?: boolean }) {
  const [wish, setWish] = useState('');
  const [sent, setSent] = useState<Sent>({ at: 'idle' });

  const send = () => {
    if (!wish.trim()) {
      setSent({ at: 'error', message: 'したいことを書いてください' });
      return;
    }
    const draft = draftProposal(play, hand, wish);
    const token = loadToken();
    if (!token) {
      window.open(newIssueUrl(draft), '_blank', 'noopener');
      setSent({
        at: 'error',
        message:
          'トークンが無いので、GitHub の画面で送ってください（「設定」で入れると、ここから送れます）',
      });
      return;
    }
    setSent({ at: 'sending' });
    postProposal(draft, token)
      .then((issue) => {
        setWish('');
        setSent({ at: 'done', number: issue.number, url: issue.html_url });
      })
      .catch((e: unknown) => {
        setSent({ at: 'error', message: e instanceof Error ? e.message : '送れませんでした' });
      });
  };

  return (
    <details className="card blank" open={open}>
      <summary>
        <span className="card-top">
          <i>白</i>白紙の札
        </span>
        <span className="card-name">手札に無いことをする</span>
        <span className="card-text">
          書いて出すと、作者への提案になる。取り込まれたら、次からこの場面で出せる札になる。
        </span>
      </summary>
      <textarea
        rows={3}
        placeholder="どうしたい？（1文でよい）"
        aria-label="したいこと"
        value={wish}
        onChange={(e) => {
          setWish(e.target.value);
        }}
      />
      <button type="button" onClick={send} disabled={sent.at === 'sending'}>
        白紙の札を出す
      </button>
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
    </details>
  );
}
