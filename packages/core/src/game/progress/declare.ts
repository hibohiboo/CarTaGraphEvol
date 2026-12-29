import { currentBeat, type Play } from '../play.ts';
import type { Declaration, Result } from '../footprint/footprint.ts';

export const declare = (play: Play, declared: Declaration, ...results: Result[]): Play => ({
  ...play,
  footprints: [
    ...play.footprints,
    { beatId: play.beatId, beat: currentBeat(play), in: play.now.in, declared, results },
  ],
  frames: [],
});

export const happen = (play: Play, ...results: Result[]): Play => ({
  ...play,
  footprints: play.footprints.map((f, i, all) =>
    i === all.length - 1 ? { ...f, results: [...f.results, ...results] } : f,
  ),
});

export function unfocus(play: Play): Play {
  const { focus: _, ...rest } = play;
  return rest;
}
