import { describe, expect, it } from 'vitest';
import type { JobGrowth } from '@cartagraph/schema/game/growth.ts';
import {
  atLevel,
  isGrower,
  pickSkill,
  riseOf,
  skillsOf,
  toggleSkill,
} from '../../src/card/growth.ts';
import type { CharacterBook } from '../../src/card/types.ts';
import type { Ending } from '../../src/roster/memories.ts';
import { finishAdventure, type Roster } from '../../src/roster/roster.ts';
import { beginParty } from '../../src/game/progress/start.ts';
import { leaderOf } from '../../src/game/party/members.ts';
import { beat, book as plain } from '@cartagraph/schema/tests/fixtures.ts';

const bookOf = (
  learn: JobGrowth['learn'],
  levels = [{ acts: ['fire'] }, { acts: ['storm', 'smash'], hp: 2 }],
) =>
  ({
    ...plain,
    growth: { xp: [0, 2], jobs: { f: { learn, fight: 'hit', levels } } },
  }) satisfies CharacterBook;

const who = { id: 'a', name: 'セナ', origin: 'o', job: 'f', grown: { xp: 0 } };
const ids = (acts: { id: string }[] | undefined) => acts?.map((a) => a.id);

describe('経験点とレベル（#416）', () => {
  it('経験点が足りるとレベルが上がり、スロットと技が増える', () => {
    const book = bookOf('auto');
    expect(skillsOf(book, who)).toMatchObject({
      level: 1,
      slots: 1,
      next: 2,
      fight: { id: 'hit' },
    });
    const up = skillsOf(book, { ...who, grown: { xp: 3 } });
    expect(up).toMatchObject({ level: 2, slots: 2 });
    expect(ids(up?.set)).toEqual(['fire', 'storm', 'smash']);
    expect(up?.next).toBeUndefined();
  });

  it('育たない冒険者には、レベルが無い', () => {
    const { grown: _grown, ...adult } = who;
    expect(skillsOf(bookOf('auto'), adult)).toBeUndefined();
  });

  it('どちらか1つを選ぶ職業は、選ぶまで覚えず、選び直せない', () => {
    const book = bookOf('one');
    const up = atLevel(book, who, 2);
    expect(ids(skillsOf(book, up)?.set)).toEqual(['fire']);
    expect(ids(skillsOf(book, up)?.choices)).toEqual(['storm', 'smash']);
    const picked = pickSkill(book, up, 'smash');
    expect(ids(skillsOf(book, picked)?.set)).toEqual(['fire', 'smash']);
    expect(pickSkill(book, picked, 'storm')).toBe(picked);
    expect(pickSkill(book, up, 'fire')).toBe(up);
  });

  it('入れ替える職業は、スロットの数まで入れられる', () => {
    const book = bookOf('swap');
    const up = atLevel(book, who, 2);
    expect(ids(skillsOf(book, up)?.set)).toEqual(['fire', 'storm']);
    expect(ids(skillsOf(book, up)?.rest)).toEqual(['smash']);
    expect(toggleSkill(book, up, 'smash')).toBe(up);
    const swapped = toggleSkill(book, toggleSkill(book, up, 'fire'), 'smash');
    expect(ids(skillsOf(book, swapped)?.set)).toEqual(['storm', 'smash']);
  });

  it('遊びはじめると、増えたHPと技を持っている', () => {
    const book = bookOf('auto');
    const scenario = {
      id: 's',
      title: '話',
      summary: '',
      kind: 'hunt' as const,
      start: 'a',
      beats: { a: beat({ title: 'a' }) },
    };
    expect(leaderOf(beginParty(scenario, book, [atLevel(book, who, 2)]).party).hp).toBe(5);
  });
});

const xpOf = (r: Roster) => r.list.map((c) => (isGrower(c) ? c.grown.xp : undefined));

describe('結末でもらう経験点（#416）', () => {
  const book = bookOf('auto');
  const roster = { list: [who], party: [0] };
  const won: Ending = {
    run: 'r1',
    scenario: 's',
    beat: 'end',
    title: '話',
    end: '終わり',
    trail: [],
    members: [who],
    deadIds: [],
    offers: [],
    grants: [],
    keepings: [],
    kept: {},
    xp: 3,
  };

  it('同じ結末からは、1度しか入らない。別の結末からは入る', () => {
    const once = finishAdventure(roster, won, '2026-12-31', false, book);
    expect(xpOf(once)).toEqual([3]);
    const again = finishAdventure(once, { ...won, run: 'r2' }, '2026-12-31', false, book);
    expect(xpOf(again)).toEqual([3]);
    const other = finishAdventure(
      once,
      { ...won, run: 'r3', beat: 'x' },
      '2026-12-31',
      false,
      book,
    );
    expect(xpOf(other)).toEqual([6]);
  });

  it('試したときは、入らない', () => {
    expect(xpOf(finishAdventure(roster, won, '2026-12-31', true, book))).toEqual([0]);
  });

  it('レベルが上がった人だけ、増えたものを知らせる', () => {
    const after = { ...who, grown: { xp: 3 } };
    expect(riseOf(book, who, after)).toMatchObject({ level: 2, hp: 2 });
    expect(ids(riseOf(book, who, after)?.learned)).toEqual(['storm', 'smash']);
    expect(riseOf(book, after, after)).toBeUndefined();
  });
});
