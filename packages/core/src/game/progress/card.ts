import type { Dealt, Outcome, Scenario } from '../../scenario/types.ts';
import type { Equip } from '../party/gear.ts';
import type { Last, Result, Declaration } from '../footprint/footprint.ts';
import {
  type Member,
  type PickOne,
  hurtTargets,
  pickAtRandom,
  actorOf,
  standingIndexes,
  withLeader,
} from '../party/members.ts';
import type { PlayedCard } from '../../card/types.ts';
import { type Dice, rollDice } from '../dice.ts';
import { bonusFor } from '../../card/character.ts';
import { absentOf, hereOf, holding, isHeld } from '../party/split.ts';
import { type Play, currentBeat } from '../play.ts';
import { unfocus, declare } from './declare.ts';
import { havingOf, responder, focusAfter } from './answer.ts';
import type { Route } from '../party/fate.ts';
import { dealtIn } from '../../scenario/dealt.ts';
import { arrive } from './arrive.ts';
import { findFeatures } from '../../card/features.ts';
import { findKeepsakes } from '../../card/keepsakes.ts';

function exchange(held: Dealt[], outcome: Outcome): Dealt[] {
  const lose = outcome.lose ?? [];
  const kept = held.filter((h) => !lose.includes(h.card.id));
  const fresh = (outcome.gain ?? []).filter((g) => !kept.some((h) => h.card.id === g.card.id));
  return [...kept, ...fresh];
}

const obtain = (gear: Equip[], got: Equip[]): Equip[] => [
  ...gear,
  ...got.filter((g) => !gear.some((x) => x.id === g.id)),
];

const STAY: Outcome = { text: ['それでは、何も変わらなかった。'], from: 'seed' };

interface Judged {
  outcome: Outcome;
  at: Last['at'];
  roll?: Last['roll'];
}

export const BIRTH_BONUS = 1;

function judge(outcome: Outcome, at: Last['at'], { stats }: Member, dice: () => Dice): Judged {
  if (!outcome.roll) return { outcome, at };
  const d = dice();
  const { kind, target, failure, topic } = outcome.roll;
  const birth = topic && stats.birth?.topics.includes(topic) ? stats.birth.name : undefined;
  const bonus = bonusFor(stats, kind) + (birth ? BIRTH_BONUS : 0);
  const ok = d[0] + d[1] + bonus >= target;
  const roll = { kind, dice: d, bonus, target, ok, ...(birth ? { birth } : {}) };
  return ok
    ? { outcome, at, roll }
    : { outcome: failure, at: at && [...at, 'roll', 'failure'], roll };
}

function respondTo(play: Play, card: PlayedCard, actor: Member, dice: () => Dice): Judged {
  const r = responder(currentBeat(play), card, isHeld(play, card), play.tried, havingOf(play));
  const at = r && ['beats', play.beatId, ...r.at];
  return judge(r?.outcome ?? STAY, at, actor, dice);
}

interface Wounded {
  members: Member[];
  hit: number[];
  fell: boolean;
  route: Route;
}

function wound(play: Play, outcome: Outcome, actor: number, pick: PickOne): Wounded {
  const taken = outcome.hurt ?? 0;
  const before = play.party;
  const here = hereOf(play);
  const hit = hurtTargets(before, outcome, actor, pick, here);
  const members = before.map((m, i) => (hit.includes(i) ? { ...m, hp: m.hp - taken } : m));
  const limit = play.scenario.limit;
  const fell = limit !== undefined && taken > 0 && standingIndexes(members, here).length === 0;
  return { members, hit, fell, route: fell ? limit : { to: outcome.to } };
}

/** 失ったあとなので、持っているカードからは引けない */
const lostNames = (scenario: Scenario, ids: string[]): string[] =>
  ids.map((id) => dealtIn(scenario).find((d) => d.card.id === id)?.card.name ?? id);

function resultOf(play: Play, card: PlayedCard, judged: Judged, w: Wounded, actor: number): Result {
  const { outcome, at, roll } = judged;
  const party = w.members.length > 1;
  const name = (i: number) => w.members[i]?.character.name ?? '';
  const last: Last = {
    card,
    outcome,
    absent: absentOf(play),
    ...(at ? { at } : {}),
    ...(roll ? { roll } : {}),
    ...(outcome.lose ? { lost: lostNames(play.scenario, outcome.lose) } : {}),
    ...(w.fell ? { fell: true } : {}),
    ...(party ? { by: name(actor) } : {}),
    ...(party && w.hit.length > 0 ? { hurtWho: w.hit.map(name) } : {}),
  };
  return { type: 'card', last };
}

function land(play: Play, next: Play, card: PlayedCard, route: Route): Play {
  if (route.to !== undefined && route.to !== play.beatId) return arrive(next, route);
  const stay = { ...next, tried: [...play.tried, card.id] };
  const focus = focusAfter(stay, card);
  return arrive(focus === undefined ? unfocus(stay) : { ...stay, focus }, {});
}

/** 判定の出目と、ランダムにダメージを受けた人を残す */
const declaredCard = (
  card: PlayedCard,
  { outcome, roll }: Judged,
  { hit }: Wounded,
): Declaration => ({
  do: 'card',
  id: card.id,
  ...(roll ? { dice: roll.dice } : {}),
  ...(outcome.hurtWho === 'random' && hit[0] !== undefined ? { who: hit[0] } : {}),
});

function granting(play: Play, { grant }: Outcome, actor: number): Pick<Play, 'granted'> {
  const { found: granted } = findFeatures(play.granted, grant, actor);
  return granted ? { granted } : {};
}

/** その人がいるときだけ出る行動カード（here）は、その人が出す（#423） */
function namedFor(play: Play, card: PlayedCard): number[] {
  const names = currentBeat(play).sceneCards.find((c) => c.card.id === card.id)?.when?.here ?? [];
  return standingIndexes(play.party, hereOf(play)).filter((i) =>
    names.includes(play.party[i]?.character.name ?? ''),
  );
}

export function playCard(
  play: Play,
  card: PlayedCard,
  dice: () => Dice = rollDice,
  pick: PickOne = pickAtRandom,
): Play {
  if (play.now.in !== 'scene') return play;
  const members = play.party;
  const actor =
    actorOf(members, card, namedFor(play, card)) ?? actorOf(members, card, hereOf(play));
  const who = actor === undefined ? undefined : members[actor];
  if (actor === undefined || !who) return play;
  const judged = respondTo(play, card, who, dice);
  const w = wound(play, judged.outcome, actor, pick);
  const next: Play = {
    ...declare(play, declaredCard(card, judged, w), resultOf(play, card, judged, w, actor)),
    party: withLeader(w.members, ({ gear }) => ({
      gear: obtain(gear, judged.outcome.equip ?? []),
    })),
    held: exchange(play.held, judged.outcome),
    ...holding(play, judged.outcome.gain ?? []),
    ...findFeatures(play.found, judged.outcome.feature, actor),
    ...granting(play, judged.outcome, actor),
    ...findKeepsakes(play.keepsakes, judged.outcome.keepsake, actor),
  };
  return land(play, next, card, w.route);
}
