import { useMemo } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { logOf } from '@cartagraph/core/game/log/log.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TextEdits } from '../edit/useTextEdits.ts';
import { useOpenAtBottom } from './useOpenAtBottom.ts';

export function LogScene({
  play,
  book,
  fill,
  ed,
}: {
  play: Play;
  book: CharacterBook;
  fill: (t: string) => string;
  ed: TextEdits;
}) {
  useOpenAtBottom();
  const scenes = useMemo(() => logOf(play, book), [play, book]);
  return (
    <div className="log">
      {scenes.map(({ title, lines }, at) => (
        <section key={`${String(at)}:${title}`}>
          <h2>{title}</h2>
          {lines.map((l, i) => (
            <p key={`${String(i)}:${l.text}`} className={`log-${l.kind}`}>
              {fill(ed.edited(l.path) ?? l.text)}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
