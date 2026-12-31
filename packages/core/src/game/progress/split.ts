import type { SplitSpec } from '../../scenario/types.ts';
import type { Split } from '../party/split.ts';
import { namesAt } from '../party/split.ts';
import { currentBeat, type Play } from '../play.ts';
import { arrive } from './arrive.ts';
import { declare } from './declare.ts';

const fits = (play: Play, { pick }: SplitSpec, who: number[]): boolean =>
  who.length === pick && new Set(who).size === pick && who.every((i) => play.party[i]);

function splitOf(play: Play, { groups: [first, second] }: SplitSpec, who: number[]): Split {
  const all = play.party.map((_, i) => i);
  return {
    groups: [
      { id: first.id, place: first.place, who: all.filter((i) => who.includes(i)) },
      { id: second.id, place: second.place, who: all.filter((i) => !who.includes(i)) },
    ],
    holds: Object.fromEntries(
      play.held.map(({ card }) => [
        card.id,
        second.holds?.includes(card.id) ? second.id : first.id,
      ]),
    ),
  };
}

/** who は、はじめの組へ行く人の、パーティーの中の位置（#419） */
export function playSplit(play: Play, who: number[]): Play {
  const spec = currentBeat(play).split;
  if (!spec || !fits(play, spec, who)) return play;
  const split = splitOf(play, spec, who);
  const results = spec.groups.map((g, i) => ({
    type: 'split' as const,
    who: namesAt(play, split.groups[i]?.who ?? []),
    label: g.label,
  }));
  return arrive({ ...declare(play, { do: 'split', who }, ...results), split }, { to: spec.to });
}
