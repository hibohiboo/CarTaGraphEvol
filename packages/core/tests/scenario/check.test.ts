import { describe, expect, it } from 'vitest';
import { checkBook, checkScenario } from '../../src/scenario/check.ts';
import type { Scenario } from '../../src/scenario/types.ts';
import { book, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const rulesOf = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);

describe('シナリオの検査', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(scenario(), book)).toEqual([]);
  });
  it('始まりの場面が無い', () => {
    expect(rulesOf({ ...scenario(), start: 'x' })).toContain('start-exists');
  });
  it('雰囲気が空か、空白だけ（#187）', () => {
    expect(rulesOf({ ...scenario(), mood: '' })).toEqual(['mood-filled']);
    expect(rulesOf({ ...scenario(), mood: '　' })).toEqual(['mood-filled']);
  });
  it('行き先が無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byCard.talk = { text: [''], to: 'nowhere', from: 'seed' };
    expect(rulesOf(s)).toContain('target-exists');
  });
  it('たどり着けない場面がある', () => {
    const s = scenario();
    s.beats.c = { title: '', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true };
    expect(rulesOf(s)).toEqual(['reachable']);
  });
  it('結末でないのに、先へ進める場面の札が無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.sceneCards = [];
    expect(rulesOf(s)).toEqual(['can-advance']);
  });
  it('結末に札がある', () => {
    const s = scenario();
    if (s.beats.b) s.beats.b.byKind.力 = { text: [''], from: 'seed' };
    expect(rulesOf(s)).toEqual(['end-has-no-cards']);
  });
  it('応じる札が、キャラクターの札に無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byCard.fly = { text: [''], from: 'seed' };
    expect(rulesOf(s)).toEqual(['known-cards']);
  });
  it('出どころが Issue 番号になっていない', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byKind.力 = { text: [''], to: 'b', from: 0 };
    expect(rulesOf(s)).toEqual(['has-source']);
  });
});

describe('キャラクターの元データの検査', () => {
  it('整った元データは問題なし', () => {
    expect(checkBook(book)).toEqual([]);
  });
  it('生まれの札が、札の一覧に無い', () => {
    const b = structuredClone(book);
    b.origins[0]?.cards.push('nothing');
    expect(checkBook(b).map((p) => p.rule)).toEqual(['trait-cards-exist']);
  });
  it('札の id がキーと違う', () => {
    const b = structuredClone(book);
    if (b.cards.push) b.cards.push.id = 'pull';
    expect(checkBook(b).map((p) => p.rule)).toContain('card-id-matches');
  });
});
