import type { Joined } from '../../card/types.ts';
import { metOf } from './companions.ts';
import { currentBeat, type Play } from '../play.ts';

export function joinersOf(play: Play): Joined[] {
  const { end, join = [] } = currentBeat(play);
  if (!end) return [];
  return metOf(play.scenario, play.held).flatMap(({ id, companion: c }) =>
    join.includes(id) && c.adventurer
      ? [
          {
            name: c.name,
            text: c.text,
            from: play.scenario.title,
            adventurer: c.adventurer,
            ...(c.face ? { face: c.face } : {}),
          },
        ]
      : [],
  );
}
