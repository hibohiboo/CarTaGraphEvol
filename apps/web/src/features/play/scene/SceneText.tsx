import type { TextPath } from '@cartagraph/core/scenario/edit.ts';
import { EditProse } from './EditProse.tsx';
import { Prose } from './Prose.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';

/**
 * 文の並び（#29）：直しているときは書き換える欄、ふだんは直しを当てた文。
 * base は文のシナリオの中の場所。無ければ直せない
 */
export function SceneText({
  base,
  lines,
  fill,
  ed,
}: {
  base: TextPath | undefined;
  lines: string[];
  fill: (t: string) => string;
  ed: TextEdits;
}) {
  if (ed.editing && base) {
    return <EditProse base={base} lines={lines} edits={ed.edits} onEdit={ed.edit} />;
  }
  return <Prose lines={lines.map((t, i) => ed.edited(base && [...base, i]) ?? t)} fill={fill} />;
}
