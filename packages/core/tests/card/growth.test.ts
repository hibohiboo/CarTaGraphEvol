import { describe, expect, it } from 'vitest';
import type { JobGrowth } from '@cartagraph/schema/game/growth.ts';
import {
  atLevel,
  gainXp,
  hearOut,
  isGrower,
  pickSkill,
  riseOf,
  skillsOf,
  toggleSkill,
  unheardOf,
} from '../../src/card/growth.ts';
import type { CharacterBook } from '../../src/card/types.ts';
import type { Ending } from '../../src/roster/memories.ts';
import { finishAdventure, type Roster } from '../../src/roster/roster.ts';
import { beginParty } from '../../src/game/progress/start.ts';
import { leaderOf } from '../../src/game/party/members.ts';
import { beat, book as plain } from '@cartagraph/schema/tests/fixtures.ts';

const bookOf = (
  learn: JobGrowth['learn'],
  levels: JobGrowth['levels'] = [{ acts: ['fire'] }, { acts: ['storm', 'smash'], hp: 2 }],
) =>
  ({
    ...plain,
    growth: { xp: [0, 2], jobs: { f: { learn, fight: 'hit', levels } } },
  }) satisfies CharacterBook;

const TWO = [{ acts: ['fire'] }, { acts: ['storm'], hp: 2 }];
const who = { id: 'a', name: 'セナ', origin: 'o', job: 'f', grown: { xp: 0 } };
const ids = (acts: { id: string }[] | undefined) => acts?.map((a) => a.id);

describe('経験点とレベル（#416）', () => {
  it('経験点が足りるとレベルが上がり、スロットと技が増える', () => {
    const book = bookOf('auto', TWO);
    expect(skillsOf(book, who)).toMatchObject({
      level: 1,
      slots: 1,
      next: 2,
      fight: { id: 'hit' },
    });
    const up = skillsOf(book, { ...who, grown: { xp: 3 } });
    expect(up).toMatchObject({ level: 2, slots: 2 });
    expect(ids(up?.set)).toEqual(['fire', 'storm']);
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

  it('any の職業は、レベルが上がるたびに、そのレベルまでの残りから1つ選ぶ', () => {
    const levels = [{ acts: ['fire'] }, { acts: ['storm', 'smash'] }, { acts: ['hit'] }];
    const one = bookOf('any', levels);
    const book = { ...one, growth: { ...one.growth, xp: [0, 2, 5] } };
    const third = atLevel(book, who, 3);
    expect(ids(skillsOf(book, third)?.choices)).toEqual(['storm', 'smash']);
    const picked = pickSkill(book, third, 'smash');
    expect(ids(skillsOf(book, picked)?.choices)).toEqual(['storm', 'hit']);
    const done = pickSkill(book, picked, 'storm');
    expect(ids(skillsOf(book, done)?.set)).toEqual(['fire', 'smash', 'storm']);
    expect(skillsOf(book, done)?.choices).toEqual([]);
  });

  it('もらった技でスロットが足りなくなると、入れ替えられる。レベルが上がると、空いた所に入る', () => {
    const book = bookOf('one');
    const rich = { ...who, grown: { xp: 0, gifts: ['storm'] } };
    expect(skillsOf(book, who)?.swaps).toBe(false);
    expect(skillsOf(book, rich)).toMatchObject({ swaps: true, slots: 1 });
    expect(ids(skillsOf(book, rich)?.set)).toEqual(['fire']);
    expect(toggleSkill(book, rich, 'storm')).toBe(rich);
    const swapped = toggleSkill(book, toggleSkill(book, rich, 'fire'), 'storm');
    expect(ids(skillsOf(book, swapped)?.set)).toEqual(['storm']);
    // 残りが1つなので、選ばずに覚える
    expect(ids(skillsOf(book, gainXp(book, swapped, 2))?.set)).toEqual(['storm', 'smash']);
  });

  it('もらった技は、選ぶ技に並ばない。あとからもらっても、選んだ技は変わらない', () => {
    const book = bookOf('any');
    const up = atLevel(book, who, 2);
    const three = bookOf('any', [{ acts: ['fire'] }, { acts: ['storm', 'smash', 'hit'] }]);
    const gifted = { ...up, grown: { ...up.grown, gifts: ['storm'] } };
    expect(ids(skillsOf(three, gifted)?.choices)).toEqual(['smash', 'hit']);
    const late = { ...up, grown: { ...up.grown, picks: ['smash'], gifts: ['storm'] } };
    expect(skillsOf(book, late)?.choices).toEqual([]);
    expect(ids(skillsOf(book, late)?.set)).toEqual(['fire', 'smash']);
    expect(ids(skillsOf(book, late)?.rest)).toEqual(['storm']);
  });

  it('レベルで「たたかう」が替わる', () => {
    const book = bookOf('none', [{}, { fight: 'smash' }]);
    const up = atLevel(book, who, 2);
    expect(skillsOf(book, up)?.fight.id).toBe('smash');
    expect(riseOf(book, who, up)).toMatchObject({ power: 3, learned: [] });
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
  const book = bookOf('auto', TWO);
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
    expect(ids(riseOf(book, who, after)?.learned)).toEqual(['storm']);
    expect(riseOf(book, after, after)).toBeUndefined();
  });
});

describe('冒険の合間に、一人ずつ聞く（#454）', () => {
  const book = { ...bookOf('auto', [...TWO, { acts: ['smash'], hp: 1 }]) };
  const three = { ...book, growth: { ...book.growth, xp: [0, 2, 5] } };

  it('レベルが上がると、聞くまで残る。聞き終えると無くなり、次に上がるとまた出る', () => {
    expect(unheardOf(three, who)).toBeUndefined();
    const up = gainXp(three, who, 2);
    expect(unheardOf(three, up)).toMatchObject({ level: 2, hp: 2 });
    const heard = hearOut(three, up);
    expect(unheardOf(three, heard)).toBeUndefined();
    expect(unheardOf(three, gainXp(three, heard, 3))).toMatchObject({ level: 3, hp: 1 });
  });

  it('聞かずに続けて上がったら、まとめて1回になる', () => {
    const up = gainXp(three, gainXp(three, who, 2), 3);
    const rise = unheardOf(three, up);
    expect(rise).toMatchObject({ level: 3, hp: 3 });
    expect(ids(rise?.learned)).toEqual(['storm', 'smash']);
  });

  it('もらった技を持っていても、新しい技には、選んだ技だけが出る', () => {
    const one = bookOf('one');
    const gifted = { ...who, grown: { xp: 0, gifts: ['storm'] } };
    const picked = pickSkill(one, gainXp(one, gifted, 2), 'smash');
    expect(ids(unheardOf(one, picked)?.learned)).toEqual(['smash']);
  });

  it('技を選ぶ人は、選ぶまで聞き終えられない', () => {
    const one = bookOf('one');
    const up = gainXp(one, who, 2);
    expect(hearOut(one, up)).toBe(up);
    const picked = pickSkill(one, up, 'smash');
    expect(ids(unheardOf(one, picked)?.learned)).toEqual(['smash']);
    expect(unheardOf(one, hearOut(one, picked))).toBeUndefined();
  });
});
