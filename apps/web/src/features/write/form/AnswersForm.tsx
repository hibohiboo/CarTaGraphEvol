import { useState } from 'react';
import type { Outcome } from '@cartagraph/core/scenario/types.ts';
import { OutcomeForm } from './OutcomeForm.tsx';
import type { BeatOption } from './PlainFields.tsx';

/** 応じる相手の選択肢：札の id か系統と、見せる名前 */
export interface AnswerOption {
  key: string;
  label: string;
}

/**
 * 札に応じた結果（byCard）・系統に応じた結果（byKind）のフォーム（#168）。
 * 相手（札か系統）ごとに結果を1つ持つ。まだ応じていない相手を選んで足す・消すもできる
 */
export function AnswersForm({
  title,
  answers,
  options,
  beats,
  onChange,
}: {
  title: string;
  answers: Partial<Record<string, Outcome>>;
  options: AnswerOption[];
  beats: BeatOption[];
  onChange: (answers: Record<string, Outcome>) => void;
}) {
  const entries = Object.entries(answers).flatMap(([k, o]) => (o ? [[k, o] as const] : []));
  const all = Object.fromEntries(entries);
  const free = options.filter((o) => !(o.key in all));
  const [adding, setAdding] = useState('');
  const labelOf = (k: string) => options.find((o) => o.key === k)?.label ?? k;
  return (
    <fieldset className="part">
      <legend>{title}</legend>
      {entries.map(([k, o]) => (
        <div key={k} className="part-item">
          <p className="part-title">{labelOf(k)}</p>
          <OutcomeForm
            outcome={o}
            beats={beats}
            onChange={(next) => {
              onChange({ ...all, [k]: next });
            }}
          />
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const { [k]: _, ...rest } = all;
              onChange(rest);
            }}
          >
            消す
          </button>
        </div>
      ))}
      <div className="field-row">
        <select
          aria-label={`${title}の相手`}
          value={adding}
          onChange={(e) => {
            setAdding(e.target.value);
          }}
        >
          <option value="">相手を選ぶ</option>
          {free.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="secondary"
          disabled={!adding}
          onClick={() => {
            onChange({ ...all, [adding]: { text: [], from: 'seed' } });
            setAdding('');
          }}
        >
          足す
        </button>
      </div>
    </fieldset>
  );
}
