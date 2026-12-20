import { useState } from 'react';

/**
 * id と題を入れて、何かを新しく作る小さなフォーム（#168）。開くと欄が出る。
 * 場面を足す・シナリオをコピーして新しく作る、で使う
 */
export function IdTitleForm({
  summary,
  idLabel,
  button,
  valid,
  onSubmit,
}: {
  summary: string;
  idLabel: string;
  button: string;
  /** その id で作れるか */
  valid: (id: string) => boolean;
  onSubmit: (id: string, title: string) => void;
}) {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  return (
    <details>
      <summary>{summary}</summary>
      <div className="field-row">
        <label>
          {idLabel}
          <input
            value={id}
            onChange={(e) => {
              setId(e.target.value);
            }}
          />
        </label>
        <label>
          題
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
            }}
          />
        </label>
      </div>
      <button
        type="button"
        className="secondary"
        disabled={!valid(id) || !title.trim()}
        onClick={() => {
          onSubmit(id, title.trim());
          setId('');
          setTitle('');
        }}
      >
        {button}
      </button>
    </details>
  );
}
