import { useMemo } from 'react';
import { logOf, type LogScene as LoggedScene } from '@cartagraph/core/game/footprint/log.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import type { TextEdits } from '../edit/useTextEdits.ts';
import { Talk } from '../../../components/talk/Talk.tsx';
import { linesWith } from './lines.ts';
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
  const party = play.party.map((m) => m.character);
  return (
    <div className="log">
      {scenes.map(({ title, place, lines }, at) => (
        <section key={`${String(at)}:${title}`}>
          {place === undefined ? null : <p className="place-now">{place}</p>}
          <h2>{title}</h2>
          <Talk lines={linesWith(lines, fill, ed)} party={party} />
        </section>
      ))}
    </div>
  );
}
