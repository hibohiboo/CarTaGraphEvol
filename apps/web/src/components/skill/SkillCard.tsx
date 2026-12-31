import type { Act } from '@cartagraph/core/card/types.ts';
import { CardView } from '../card/CardView.tsx';
import { actNotes, countLabel } from './act-note.ts';

export function SkillCard({
  act: a,
  chosen,
  onPlay,
}: {
  act: Act;
  chosen?: boolean;
  onPlay?: (() => void) | undefined;
}) {
  return (
    <CardView
      card={{ id: a.id, name: a.name, kind: a.kind, text: a.text }}
      label={countLabel(a)}
      note={actNotes(a).join('　')}
      {...(chosen === undefined ? {} : { chosen })}
      {...(onPlay ? { onPlay } : {})}
    />
  );
}
