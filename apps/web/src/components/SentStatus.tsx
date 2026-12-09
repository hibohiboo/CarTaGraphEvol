import type { ReactNode } from 'react';

/** 送った結果（送っている途中は、useActionState の pending で見る） */
export type Sent =
  { at: 'idle' } | { at: 'done'; number: number; url: string } | { at: 'error'; message: string };

/** Issue・PR を作る Promise を待って、送った結果にする */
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

/** 送っている途中・失敗・送った先を1行で出す */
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
