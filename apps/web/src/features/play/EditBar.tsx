import { useState } from 'react';
import type { TextEdit } from '@cartagraph/core/scenario/edit.ts';
import { openTextPr } from '../../lib/github.ts';
import { loadToken } from '../../lib/token-store.ts';

type Sent =
  | { at: 'idle' | 'sending' }
  | { at: 'done'; number: number; url: string }
  | { at: 'error'; message: string };

/** 文を直す切り替えと、直した文を PR にするボタン（#29） */
export function EditBar({
  scenario,
  editing,
  edits,
  onToggle,
  onSent,
}: {
  scenario: { id: string; title: string };
  editing: boolean;
  edits: TextEdit[];
  onToggle: () => void;
  onSent: () => void;
}) {
  const [sent, setSent] = useState<Sent>({ at: 'idle' });
  const send = () => {
    const token = loadToken();
    if (!token) {
      setSent({ at: 'error', message: '「設定」でトークンを入れると、PR を作れます' });
      return;
    }
    setSent({ at: 'sending' });
    openTextPr(scenario, edits, token)
      .then((pr) => {
        setSent({ at: 'done', number: pr.number, url: pr.html_url });
        onSent();
      })
      .catch((e: unknown) => {
        setSent({ at: 'error', message: e instanceof Error ? e.message : 'PR を作れませんでした' });
      });
  };
  return (
    <div className="edit-bar">
      <div className="row">
        <button type="button" className="secondary" aria-pressed={editing} onClick={onToggle}>
          {editing ? '直すのをやめる' : '文を直す'}
        </button>
        {edits.length > 0 ? (
          <button type="button" onClick={send} disabled={sent.at === 'sending'}>
            {edits.length}か所を PR にする
          </button>
        ) : null}
      </div>
      {editing ? (
        <p className="status">
          場面の文と応えの文を、その場で書き換えられる。PR がマージされると、遊ぶ画面に出る。
        </p>
      ) : null}
      <p className="status">
        {sent.at === 'sending' ? 'PR を作っています…' : null}
        {sent.at === 'error' ? sent.message : null}
        {sent.at === 'done' ? (
          <>
            PR を作りました：
            <a href={sent.url} target="_blank" rel="noopener noreferrer">
              #{sent.number}
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}
