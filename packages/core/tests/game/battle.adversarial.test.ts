import { describe, expect, it } from 'vitest';
import escortJson from '../../../../scenarios/escort.json';
import bookJson from '../../../../data/character.json';
import { parseCharacterBook } from '@cartagraph/schema/game/card.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { jobOf } from '../../src/card/character.ts';
import { memberAt, turnOf } from '../../src/game/battle.ts';
import { membersOf } from '../../src/game/members.ts';
import {
  beginParty,
  currentBeat,
  maxOf,
  playAct,
  playCard,
  type Play,
} from '../../src/game/play.ts';

const book = parseCharacterBook(bookJson);
const escort = parseScenario(escortJson);

/** 戦闘で、手番の人がいつも職業の最初の技を、ふつうの出目（7）で出す */
function fightThrough(p: Play): Play {
  let play = p;
  for (let i = 0; i < 200 && play.battle; i++) {
    const t = turnOf(play.battle);
    const at = t && memberAt(t.key);
    const m = at === undefined ? undefined : membersOf(play)[at];
    const act = m && book.acts[jobOf(book, m.character).acts[0] ?? ''];
    if (!act) break;
    play = playAct(play, act, undefined, () => [3, 4]);
  }
  return play;
}

/** 街道の護衛を、仲間を誘わず、罠を避けて野盗の戦いまで進め、戦い抜く */
function escortWith(job: string, size: number): Play {
  const party = Array.from({ length: size }, (_, i) => ({
    name: `冒険者${String(i)}`,
    origin: 'mountain',
    job,
  }));
  let p = beginParty(escort, book, party);
  for (const id of ['take-job', 'pass-by', 'cross', 'look-up', 'cut-rope']) {
    const c = currentBeat(p).sceneCards.find((x) => x.card.id === id)?.card;
    if (!c) throw new Error(id);
    p = playCard(p, c, () => [6, 6]);
  }
  return fightThrough(p);
}

describe('街道の護衛の強さ（#153）', () => {
  it.each(['warrior', 'swordsman'])(
    '4人（%s）で戦っても、野盗との戦いで、パーティーの HP が合わせて3以上減る',
    (job) => {
      const p = escortWith(job, 4);
      const lost = membersOf(p).reduce((n, m) => n + maxOf(m).hp - m.hp, 0);
      expect(lost).toBeGreaterThanOrEqual(3);
    },
  );
});
