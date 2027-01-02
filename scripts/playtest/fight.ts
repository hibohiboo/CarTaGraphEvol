import { jobOf } from '@cartagraph/core/card/character.ts';
import type { Act, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  foesOf,
  memberIndexOf,
  nextMoveOf,
  turnOf,
  type BattleState,
  type Fighter,
} from '@cartagraph/core/game/battle/battle.ts';
import { guardOf, isUseful } from '@cartagraph/core/game/battle/effects.ts';
import { noticesOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { canUse } from '@cartagraph/core/game/battle/turn.ts';
import type { Member } from '@cartagraph/core/game/party/members.ts';
import { battleOf, type Play } from '@cartagraph/core/game/play.ts';
import { playAct } from '@cartagraph/core/game/progress/act.ts';
import { enter } from '@cartagraph/core/game/progress/arrive.ts';
import { beginParty } from '@cartagraph/core/game/progress/start.ts';
import type { Battle, Scenario } from '@cartagraph/core/scenario/types.ts';

export interface Fought {
  won: boolean;
  rounds: number;
  /** 倒れた人の名前 */
  down: string[];
  /** はじめと終わりの HP の差。技で払った分も入る */
  lost: number;
  /** 出した技の名前。出した順 */
  used: string[];
  /** 敵が出した技の名前。出した順 */
  foeUsed: string[];
}

/** 1カウントあたりのダメージの見込み。確率までは数えない */
function blow(b: BattleState, act: Act, pc: Fighter, foe: Fighter): number {
  const raw = act.damage + (pc.power ?? 0) + (b.edge ?? 0);
  const guard = act.pierce ? 0 : guardOf(foe);
  const n = Math.min(guard > 0 ? Math.max(raw - guard, 1) : raw, foe.hp);
  return (n * (act.all ? foesOf(b).length : 1)) / act.count;
}

/** 敵が1カウントあたりに与えるダメージ */
const threatOf = (f: Fighter): number => {
  const next = nextMoveOf(f);
  return next ? next.damage / next.count : 0;
};

/** 遅らせて減らせるダメージの見込み */
const worthOfDaze = (b: BattleState, foe: Fighter, { slow = 0, count, all }: Act): number =>
  (all ? foesOf(b) : [foe])
    .filter((f) => !f.hindered)
    .reduce((n, f) => n + (slow * threatOf(f)) / count, 0);

/** ダメージの無い技の見込み。1つの技に、効き目は1つだけ書く */
function worthOfHelp(b: BattleState, act: Act, pc: Fighter, foe: Fighter): number {
  const early = b.round === 1 ? 1 : 0;
  const worths: [unknown, number][] = [
    [act.slow, worthOfDaze(b, foe, act)],
    [act.light, 2 * early],
    [act.edge, 2.5 * early],
    [act.cue, 1],
    [act.dodge, pc.hp >= 2 ? 1.8 : 0],
    [act.ward, pc.hp >= 3 && b.round % 2 === 1 ? 1.6 : 0],
  ];
  return worths.find(([has]) => has)?.[1] ?? 0;
}

/** 当てた敵の動きをじゃまする技の見込み */
function worthOfHinder(act: Act, foe: Fighter): number {
  const free = foe.count > 0 && !foe.hindered;
  const worths: [unknown, number][] = [
    [act.strip && guardOf(foe) > 0 && !foe.stripped, 2],
    [free && foe.count <= (act.slow ?? 0), 1.5],
    [act.blind && free && !foe.blinded, 1.6],
  ];
  return worths.find(([on]) => on)?.[1] ?? 0;
}

/** 遊ぶ人がしそうなこと。技の中身だけを見て決め、強さの計算はしつくさない */
function worth(b: BattleState, act: Act, pc: Fighter, foe: Fighter): number {
  if (act.damage === 0) return worthOfHelp(b, act, pc, foe);
  const tired = act.hp && pc.hp <= 2 ? 0 : 1;
  return Math.max(worthOfHinder(act, foe), blow(b, act, pc, foe) * tired);
}

function choose(b: BattleState, pc: Fighter, m: Member, book: CharacterBook) {
  const acts = jobOf(book, m.character)
    .acts.flatMap((id) => book.acts[id] ?? [])
    .filter((a) => canUse(a, m.mp, pc.hp) && isUseful(b, a));
  return acts
    .flatMap((act) => foesOf(b).map((foe) => ({ act, foe, worth: worth(b, act, pc, foe) })))
    .reduce((best, x) => (x.worth > best.worth ? x : best));
}

/** 直前の手番で、敵が出した技 */
function foeMovesIn(play: Play, battle: Battle | undefined): string[] {
  const names = (battle?.foes ?? []).flatMap((f) => f.moves.map((m) => `${f.name}の${m.name}`));
  return noticesOf(play).flatMap((n) => names.filter((name) => n === `${name}！`));
}

export function fight(
  scenario: Scenario,
  beatId: string,
  book: CharacterBook,
  party: Character[],
): Fought {
  let play: Play = enter(beginParty(scenario, book, party), beatId);
  const used: string[] = [];
  const battle = scenario.beats[beatId]?.battle;
  const foeUsed = foeMovesIn(play, battle);
  let rounds = 1;
  const full = play.party.reduce((n, m) => n + m.hp, 0);
  for (let b = battleOf(play); b && rounds < 50; b = battleOf(play)) {
    rounds = b.round;
    const pc = turnOf(b);
    const m = pc && play.party[memberIndexOf(pc.key) ?? -1];
    if (!pc || !m) throw new Error('冒険者の手番ではありません');
    const { act, foe } = choose(b, pc, m, book);
    used.push(`${m.character.name}の${act.name}`);
    play = playAct(play, act, foe.key);
    foeUsed.push(...foeMovesIn(play, battle));
  }
  const won = play.beatId === battle?.win;
  return {
    won,
    rounds,
    down: play.party.filter((m) => m.hp <= 0).map((m) => m.character.name),
    lost: full - play.party.reduce((n, m) => n + m.hp, 0),
    used,
    foeUsed,
  };
}
