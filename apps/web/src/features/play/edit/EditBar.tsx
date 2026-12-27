import { startTransition, useActionState } from 'react';
import type { TextEdit } from '@cartagraph/core/scenario/edit.ts';
import { SentStatus, sentOf, type Sent } from '../../../components/SentStatus.tsx';
import { openTextPr } from '../../../lib/github.ts';
import { loadToken } from '../../../lib/token-store.ts';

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
  const [sent, send, pending] = useActionState(
    async (): Promise<Sent> => {
      const token = loadToken();
      if (!token) return { at: 'error', message: '「設定」でトークンを入れると、PR を作れます' };
      const result = await sentOf(openTextPr(scenario, edits, token), 'PR を作れませんでした');
      if (result.at === 'done') onSent();
      return result;
    },
    { at: 'idle' },
  );
  if (!editing && edits.length === 0 && sent.at === 'idle') return null;
  return (
    <div className="edit-bar">
      <div className="row">
        {editing ? (
          <button type="button" className="secondary" onClick={onToggle}>
            直すのをやめる
          </button>
        ) : null}
        {edits.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              startTransition(send);
            }}
            disabled={pending}
          >
            {edits.length}か所を PR にする
          </button>
        ) : null}
      </div>
      {editing ? (
        <p className="status">
          シーンの描写と結果の文を、その場で書き換えられる。PR がマージされると、遊ぶ画面に出る。
        </p>
      ) : null}
      <SentStatus
        sent={sent}
        pending={pending}
        sending="PR を作っています…"
        done="PR を作りました"
      />
    </div>
  );
}
