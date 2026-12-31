import { type Play, battleOf } from '../play.ts';
import { declare, happen } from './declare.ts';
import { leaderOf, maxVitalsOf, withLeader, battleStatsOf } from '../party/members.ts';
import { hereOf } from '../party/split.ts';
import { toggle, EQUIP_COUNT } from '../party/gear.ts';
import { turnOf, pcKey, refit, spendCount, framesOf } from '../battle/battle.ts';
import type { Result } from '../footprint/footprint.ts';
import { advanceToPlayerTurn } from '../battle/turn.ts';
import { settle } from './arrive.ts';

/** 装備は、いまはリーダーの分だけ付け外しする（#147）。戦闘ではリーダーの手番に。二手に分かれているあいだは、その場にいるときに */
export function canEquip(play: Play): boolean {
  const b = battleOf(play);
  if (play.now.in === 'trial' || !hereOf(play).includes(0)) return false;
  return b === undefined || turnOf(b)?.key === pcKey(0);
}

/** 戦闘の外なら、手番は使わない */
export function playEquip(play: Play, id: string, on: boolean): Play {
  const lead = leaderOf(play.party);
  const gear = toggle(lead.gear, id, on);
  const g = lead.gear.find((x) => x.id === id);
  const b = battleOf(play);
  if (!gear || !g || !canEquip(play)) return play;
  const result: Result = {
    type: 'equip',
    gear: { id: g.id, name: g.name, text: g.text },
    on,
  };
  const max = maxVitalsOf({ ...lead, gear });
  const worn = { gear, hp: Math.min(lead.hp, max.hp), mp: Math.min(lead.mp, max.mp) };
  const next: Play = {
    ...declare(play, { do: 'equip', id, on }),
    party: withLeader(play.party, () => worn),
  };
  if (!b) return happen(next, result);
  const fitted = refit(
    spendCount(b, pcKey(0), EQUIP_COUNT),
    pcKey(0),
    battleStatsOf(leaderOf(next.party)),
  );
  const after = advanceToPlayerTurn(fitted);
  const frames = framesOf(b, { b: fitted, lines: [result] }, after.frames);
  return settle(next, after.b, [result, ...after.lines], frames);
}
