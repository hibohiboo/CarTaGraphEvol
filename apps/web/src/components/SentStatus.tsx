import type { ReactNode } from 'react';

/** 送っている途中は、useActionState の pending で見る */
export type Sent =
  { at: 'idle' } | { at: 'done'; number: number; url: string } | { at: 'error'; message: string };

/** トークンが無いときの、送るボタンの名前 */
export const TO_GITHUB = 'GitHub の画面で送る';

/** トークンが無いとき。送れたかは、ここからは分からない（#437） */
export const HANDED: Sent = {
  at: 'error',
  message:
    'GitHub の画面を開きました。そこで送ってください（「設定」でトークンを入れると、ここから送れます）',
};

export async function sentOf(
  made: Promise<{ number: number; html_url: string }>,
  failed: string,
): Promise<Sent> {
  try {
    const { number, html_url } = await made;
    return { at: 'done', number, url: html_url };
  } catch (e) {
    return { at: 'error', message: e instanceof Error ? e.message : failed };
  }
}

function text(sent: Sent, done: string): ReactNode {
  if (sent.at === 'idle') return null;
  if (sent.at === 'error') return sent.message;
  return (
    <>
      {done}：
      <a href={sent.url} target="_blank" rel="noopener noreferrer">
        #{sent.number}
      </a>
    </>
  );
}

export function SentStatus({
  sent,
  pending,
  sending = '送っています…',
  done = '送りました',
}: {
  sent: Sent;
  pending: boolean;
  sending?: string;
  done?: string;
}) {
  return <p className="status">{pending ? sending : text(sent, done)}</p>;
}
