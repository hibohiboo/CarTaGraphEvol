import { useMemo } from 'react';
import { logOf } from '@cartagraph/core/game/footprint/log.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TextEdits } from '../edit/useTextEdits.ts';
import { useOpenAtBottom } from './useOpenAtBottom.ts';

export function LogScene({
  play,
  fill,
  ed,
}: {
  play: Play;
  fill: (t: string) => string;
  ed: TextEdits;
}) {
  useOpenAtBottom();
  const scenes = useMemo(() => logOf(play), [play]);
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
