import { startTransition, useActionState, useState } from 'react';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { draftProposal } from '@cartagraph/core/proposal/draft.ts';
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

export function BlankCard({
  play,
  trail,
  hand,
  open,
}: {
  play: Play;
  trail: TrailScene[];
  hand: Card[];
  open?: boolean;
}) {
  const [wish, setWish] = useState('');
  const [handed, setHanded] = useState('');
  const [sent, send, pending] = useActionState(
    async (): Promise<Sent> => {
      if (!wish.trim()) return { at: 'error', message: 'したいことを書いてください' };
      const draft = draftProposal(play, hand, wish, trail);
      const token = loadToken();
      if (!token) {
        window.open(newIssueUrl(draft), '_blank', 'noopener');
        setHanded(wish);
        setWish('');
        return HANDED;
      }
      const result = await sentOf(postProposal(draft, token), '送れませんでした');
      if (result.at === 'done') {
        setWish('');
        setHanded('');
      }
      return result;
    },
    { at: 'idle' },
  );

  return (
    <details className="card blank" open={open}>
      <summary>
        <span className="card-top">
          <i>白</i>白紙
        </span>
        <span className="card-name">手札に無いことをする</span>
        <span className="card-text">
          書いて出すと、作者への提案になる。取り込まれたら、次からこのシーンで出せるカードになる。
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
      <button
        type="button"
        onClick={() => {
          startTransition(send);
        }}
        disabled={pending}
      >
        {loadToken() ? '白紙のカードを出す' : TO_GITHUB}
      </button>
      <SentStatus sent={sent} pending={pending} />
      <GiveBack handed={handed} now={wish} onBack={setWish} />
    </details>
  );
}
