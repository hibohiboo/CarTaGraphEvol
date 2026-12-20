import { useState } from 'react';
import { linesOf } from '@cartagraph/core/scenario/write.ts';

/**
 * 段落の並びを書く欄（#168）。1行が1段落で、空の行は捨てる。
 * 書いている途中の空の行は消さないように、欄の文はここに持つ（並びが外から変わったら key で作り直す）
 */
export function LinesField({
  label,
  lines,
  onChange,
}: {
  label: string;
  lines: string[];
  onChange: (lines: string[]) => void;
}) {
  const [text, setText] = useState(lines.join('\n'));
  return (
    <label className="field-block">
      <span className="field-label">{label}</span>
      <textarea
        rows={Math.max(2, lines.length + 1)}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(linesOf(e.target.value));
        }}
      />
    </label>
  );
}
