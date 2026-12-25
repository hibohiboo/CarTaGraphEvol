import { startTransition, useActionState } from 'react';
import { loadToken } from '../../lib/token-store.ts';
import { SentStatus, sentOf, type Sent } from '../SentStatus.tsx';

/**
 * 直したものを PR にするボタンと、送った結果（#168・#225）。
 * PR を作るには「設定」のトークン（Contents と Pull requests の書き込み）が要る
 */
export function PrBar({
  label,
  changed,
  content,
  blocked,
  open,
}: {
  label: string;
  /** 直したものがあるか。無ければ押せない */
  changed: boolean;
  /** PR にする中身。同じ中身を2回送らず、あとから直した分が入っていないと知らせるために見比べる */
  content: object;
  /** 検査で見つかった問題の数。あれば PR にしない */
  blocked: number;
  open: (token: string) => Promise<{ number: number; html_url: string }>;
}) {
  const [{ sent, content: sentContent }, send, pending] = useActionState(
    async (): Promise<{ sent: Sent; content?: object }> => {
      const token = loadToken();
      const result: Sent = token
        ? await sentOf(open(token), 'PR を作れませんでした')
        : { at: 'error', message: '「設定」でトークンを入れると、PR を作れます' };
      return { sent: result, content };
    },
    { sent: { at: 'idle' } },
  );
  const made = sent.at === 'done';
  const same = sentContent === content;
  return (
    <div className="pr-bar">
      <button
        type="button"
        disabled={pending || !changed || blocked > 0 || (made && same)}
        onClick={() => {
          startTransition(send);
        }}
      >
        {label}
      </button>
      {blocked > 0 ? <p className="status">検査の問題が{blocked}つあります</p> : null}
      <SentStatus
        sent={sent}
        pending={pending}
        sending="PR を作っています…"
        done="PR を作りました"
      />
      {made && !same && !pending ? (
        <p className="status">このあとの直しは、まだ入っていません</p>
      ) : null}
    </div>
  );
}
