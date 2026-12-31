import { type Play, currentBeat, SCENE } from '../play.ts';
import { unfocus, happen } from './declare.ts';
import { metOf } from '../party/companions.ts';
import { absentOf, holding, placeOf } from '../party/split.ts';
import { battleStatsOf } from '../party/members.ts';
import {
  openBattle,
  shiftFrames,
  type BattleState,
  type Frame,
  pcsOf,
  battleEndOf,
  type BattleEnd,
} from '../battle/battle.ts';
import { advanceToPlayerTurn } from '../battle/turn.ts';
import { type Result, noticesOf } from '../footprint/footprint.ts';
import { type Found, findFeatures } from '../../card/features.ts';
import { wordsOf } from '../../scenario/natures.ts';
import { type Route, nextPendingFate, routeTo } from '../party/fate.ts';

export function enter(play: Play, beatId: string): Play {
  const deal = play.scenario.beats[beatId]?.deal ?? [];
  const fresh = deal.filter((d) => !play.held.some((h) => h.card.id === d.card.id));
  const moved = { ...unfocus(play), beatId, tried: [], held: [...play.held, ...fresh] };
  const next = { ...moved, ...holding(moved, fresh) };
  const dealt = fresh.map((d) => d.card);
  const words = wordsOf(next);
  const place = placeOf(next);
  return startBattleIfAny(
    happen(next, {
      type: 'enter',
      beatId,
      beat: currentBeat(next),
      dealt,
      words,
      absent: absentOf(next),
      ...(place === undefined ? {} : { place }),
    }),
  );
}

function startBattleIfAny(play: Play): Play {
  const spec = currentBeat(play).battle;
  if (!spec) return play;
  const allies = metOf(play.scenario, play.held).flatMap((m) =>
    m.companion.battle
      ? [
          {
            id: m.id,
            name: m.companion.name,
            battle: m.companion.battle,
            ...(m.companion.command ? { command: true } : {}),
          },
        ]
      : [],
  );
  const heroes = play.party.map((m) => ({
    name: m.character.name,
    hp: m.hp,
    ...battleStatsOf(m),
  }));
  const opened = openBattle(spec, heroes, allies);
  const { b, lines, frames } = advanceToPlayerTurn(opened);
  // 「戦闘が始まった」を読んでから、ボードを出す
  return settle(
    play,
    b,
    [{ type: 'battle' }, ...lines],
    [{ upto: 1, b: opened }, ...shiftFrames(frames, 1)],
  );
}

/** frames の行の数は、results の中で数えたもの。これまでの知らせの後ろに付ける（#115） */
export function settle(play: Play, b: BattleState, results: Result[], frames: Frame[]): Play {
  const pcs = pcsOf(b);
  const members = play.party.map((m, i) => ({ ...m, hp: pcs[i]?.hp ?? m.hp }));
  const next: Play = {
    ...happen(play, ...results),
    party: members,
    frames: [...play.frames, ...shiftFrames(frames, noticesOf(play).length)],
  };
  const end = battleEndOf(b);
  return end ? finish(next, end) : { ...next, now: { in: 'battle', battle: b } };
}

/** 戦闘で見つけた特徴を、足跡に残す */
export function discover(play: Play, found: Found[] | undefined): Play {
  const features = (found ?? []).slice(play.found?.length ?? 0).map((f) => f.feature);
  return found && features.length > 0
    ? { ...happen(play, { type: 'found', features }), found }
    : play;
}

export function finish(play: Play, end: BattleEnd): Play {
  const spec = currentBeat(play).battle;
  // 終わり方で見つかる特徴は、パーティーの全員が見つける（#201）
  const found = play.party.reduce(
    (seen, _member, by) => findFeatures(seen, spec?.feature?.[end], by).found,
    play.found,
  );
  return arrive(discover({ ...happen(play, { type: 'end', end }), now: SCENE }, found), {
    to: spec?.[end],
    dead: spec?.dead?.[end],
    wiped: spec?.wiped,
  });
}

export function arrive(play: Play, route: Route): Play {
  const members = play.party;
  if (play.scenario.deadly && nextPendingFate(members) !== undefined) {
    return { ...play, now: { in: 'trial', route } };
  }
  const to = routeTo(members, route);
  return to === undefined || to === play.beatId ? play : enter(play, to);
}
