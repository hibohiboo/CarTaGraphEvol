import type { TextPath } from '@cartagraph/core/scenario/edit.ts';
import { EditProse } from './EditProse.tsx';
import { Prose } from './Prose.tsx';
import type { TextEdits } from '../edit/useTextEdits.ts';

/** base は、文のシナリオの中の場所。無ければ直せない */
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
