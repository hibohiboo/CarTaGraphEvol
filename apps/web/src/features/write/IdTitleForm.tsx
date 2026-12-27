import { useState } from 'react';

export function IdTitleForm({
  summary,
  idLabel,
  nameLabel,
  button,
  valid,
  onSubmit,
}: {
  summary: string;
  idLabel: string;
  nameLabel: string;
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
          {nameLabel}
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
