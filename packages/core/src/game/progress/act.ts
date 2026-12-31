import { type Play, battleOf, currentBeat } from '../play.ts';
import { declare } from './declare.ts';
import { turnOf, memberIndexOf, type BattleState, spendCount, framesOf } from '../battle/battle.ts';
import {
  FLEE_COUNT,
  canUse,
  pcTurn,
  advanceToPlayerTurn,
  noticed,
  allyTurn,
} from '../battle/turn.ts';
import { isUseful } from '../battle/effects.ts';
import { finish, settle, discover } from './arrive.ts';
import type { Card, Act } from '../../card/types.ts';
import { type Dice, rollDice } from '../dice.ts';
import { bonusFor } from '../../card/character.ts';
import type { Declaration } from '../footprint/footprint.ts';
import { findFeatures } from '../../card/features.ts';

function pcTurnOf(play: Play) {
  const b = battleOf(play);
  const pc = b && turnOf(b);
  const at = pc && memberIndexOf(pc.key);
  const member = at === undefined ? undefined : play.party[at];
  return b && pc && at !== undefined && member ? { b, pc, at, member } : undefined;
}

function flee(play: Play, b: BattleState, key: string): Play {
  if (!canFlee(play)) return play;
  const away = spendCount(b, key, FLEE_COUNT);
  return finish({ ...declare(play, { do: 'flee' }), frames: [{ upto: 0, b: away }] }, 'flee');
}

export const FLEE: Card = {
  id: 'flee',
  name: '逃げる',
  kind: '身のこなし',
  text: '戦いから逃げ出す。',
};

export const canFlee = (play: Play): boolean =>
  play.now.in === 'battle' && currentBeat(play).battle?.flee !== undefined;

export function playAct(
  play: Play,
  act: Act | 'flee',
  target?: string,
  dice: () => Dice = rollDice,
): Play {
  const t = pcTurnOf(play);
  if (!t) return play;
  const { b, pc, at, member } = t;
  if (act === 'flee') return flee(play, b, pc.key);
  if (!canUse(act, member.mp, pc.hp) || !isUseful(b, act)) return play;
  const turn = pcTurn(b, pc, act, bonusFor(member.stats, act.kind), dice, target);
  const after = advanceToPlayerTurn(turn.b);
  const next: Play = {
    ...declare(play, {
      do: 'act',
      id: act.id,
      ...(turn.dice ? { dice: turn.dice } : {}),
      ...(target === undefined ? {} : { target }),
    }),
    party: play.party.map((m, i) => (i === at ? { ...m, mp: m.mp - (act.mp ?? 0) } : m)),
  };
  return settle(
    next,
    after.b,
    [...noticed(turn.lines), ...after.lines],
    framesOf(b, turn, after.frames),
  );
}

export function playMove(play: Play, by: string, name: string, target?: string): Play {
  const b = battleOf(play);
  const turn = b && allyTurn(b, `ally:${by}`, name, target);
  if (!turn) return play;
  const after = advanceToPlayerTurn(turn.b);
  const move = turnOf(b)?.moves.find((m) => m.name === name);
  const declared: Declaration = {
    do: 'move',
    by,
    name,
    ...(target === undefined ? {} : { target }),
  };
  // 指示した行動で見つかる特徴は、リーダーが見つける（#201）
  const next = discover(declare(play, declared), findFeatures(play.found, move?.feature, 0).found);
  return settle(
    next,
    after.b,
    [...noticed(turn.lines), ...after.lines],
    framesOf(b, turn, after.frames),
  );
}
