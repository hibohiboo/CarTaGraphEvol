import { nextPendingFate, rollFate } from '../party/fate.ts';
import type { Result } from '../footprint/footprint.ts';
import { rollDice, type Dice } from '../dice.ts';
import { SCENE, trialOf, type Play } from '../play.ts';
import { arrive } from './arrive.ts';
import { declare } from './declare.ts';

/** 運命のカードを待っているところで振ると、そのカードを使う */
export function playFate(play: Play, dice: () => Dice = rollDice): Play {
  const trial = trialOf(play);
  const members = play.party;
  const at = nextPendingFate(members);
  const who = at === undefined ? undefined : members[at];
  if (!trial || !who) return play;
  const d = dice();
  const rolled = rollFate(who, d, trial.failed !== undefined);
  const next: Play = {
    ...declare(
      play,
      { do: 'fate', dice: d },
      ...rolled.lines.map((text): Result => ({ type: 'fate', text })),
    ),
    party: members.map((m, i) => (i === at ? rolled.member : m)),
  };
  return rolled.end === 'wait'
    ? { ...next, now: { ...trial, failed: d } }
    : arrive({ ...next, now: SCENE }, trial.route);
}
