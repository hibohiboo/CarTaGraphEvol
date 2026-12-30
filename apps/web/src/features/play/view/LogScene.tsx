import { useMemo } from 'react';
import { logOf, type LogScene as LoggedScene } from '@cartagraph/core/game/footprint/log.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TextEdits } from '../edit/useTextEdits.ts';
import { useOpenAtBottom } from './useOpenAtBottom.ts';

export function LogScene({
  play,
  told = [],
  fill,
  ed,
}: {
  play: Play;
  told?: LoggedScene[] | undefined;
  fill: (t: string) => string;
  ed: TextEdits;
}) {
  useOpenAtBottom();
  const scenes = useMemo(() => [...told, ...logOf(play)], [told, play]);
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
