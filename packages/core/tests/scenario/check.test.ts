import { describe, expect, it } from 'vitest';
import { checkBook, checkScenario } from '../../src/scenario/check.ts';
import type { CharacterBook } from '../../src/card/types.ts';
import { LEADS } from '../../src/scenario/natures.ts';
import type { Scenario } from '../../src/scenario/types.ts';
import { book, scenario } from '@cartagraph/schema/tests/fixtures.ts';

const rulesOf = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);
const growthRules = (growth: CharacterBook['growth']) =>
  checkBook({ ...book, growth }).map((p) => p.rule);

describe('シナリオの検査', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(scenario(), book)).toEqual([]);
  });
  it('始まりのシーンが無い', () => {
    expect(rulesOf({ ...scenario(), start: 'x' })).toContain('start-exists');
  });
  it('行き先が無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byCard.talk = { text: [''], to: 'nowhere', from: 'seed' };
    expect(rulesOf(s)).toContain('target-exists');
  });
  it('たどり着けないシーンがある', () => {
    const s = scenario();
    s.beats.c = { title: '', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true };
    expect(rulesOf(s)).toEqual(['reachable']);
  });
  it('結末でないのに、先へ進める行動カードが無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.sceneCards = [];
    expect(rulesOf(s)).toEqual(['can-advance']);
  });
  it('性格で出てくる行動カードだけなら、どの性格にも先へ進めるカードが要る（#372）', () => {
    const s = scenario();
    const [go] = s.beats.a?.sceneCards ?? [];
    if (!s.beats.a || !go) throw new Error('a');
    const others = LEADS.filter((lead) => lead !== 'none');
    s.beats.a.sceneCards = [{ ...go, when: { lead: others } }];
    expect(rulesOf(s)).toEqual(['can-advance']);
    const none = { ...go, card: { ...go.card, id: 'none' } };
    s.beats.a.sceneCards.push({ ...none, when: { lead: ['none'] } });
    expect(rulesOf(s)).toEqual([]);
    s.beats.a.sceneCards.pop();
    s.beats.a.sceneCards.push({ ...none, when: { lead: ['none'], has: ['talk'] } });
    expect(rulesOf(s)).toContain('can-advance');
  });
  it('台詞の形に合わない文がある（#394）', () => {
    const s = scenario();
    if (!s.beats.a) throw new Error('a');
    s.beats.a.text = ['リサ：「よし」', '「よし」と、リサが言った。'];
    expect(rulesOf(s)).toEqual([]);
    s.beats.a.text = ['リサ：「よし」　ギルは頷いた。', 'リサ(笑顔)：「うん」'];
    s.beats.a.byCard.talk = { text: ['リサ:「うん」'], from: 'seed' };
    expect(rulesOf(s)).toEqual(['speech-alone', 'speech-alone', 'speech-alone']);
  });
  it('結末にカードがある', () => {
    const s = scenario();
    if (s.beats.b) s.beats.b.byKind.力わざ = { text: [''], from: 'seed' };
    expect(rulesOf(s)).toEqual(['end-has-no-cards']);
  });
  it('応じるカードが、キャラクターのカードに無い', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byCard.fly = { text: [''], from: 'seed' };
    expect(rulesOf(s)).toEqual(['known-cards']);
  });
  it('出どころが Issue 番号になっていない', () => {
    const s = scenario();
    if (s.beats.a) s.beats.a.byKind.力わざ = { text: [''], to: 'b', from: 0 };
    expect(rulesOf(s)).toEqual(['has-source']);
  });
});

describe('キャラクターの元データの検査', () => {
  it('整った元データは問題なし', () => {
    expect(checkBook(book)).toEqual([]);
  });
  it('生まれのカードが、カードの一覧に無い', () => {
    const b = structuredClone(book);
    b.origins[0]?.cards.push('nothing');
    expect(checkBook(b).map((p) => p.rule)).toEqual(['trait-cards-exist']);
  });
  it('カードの id がキーと違う', () => {
    const b = structuredClone(book);
    if (b.cards.push) b.cards.push.id = 'pull';
    expect(checkBook(b).map((p) => p.rule)).toContain('card-id-matches');
  });

  it('育ち方の、無い技・合わないレベルの数・増えない経験点を見つける（#416）', () => {
    const f = { learn: 'auto' as const, fight: 'hit', levels: [{}, { acts: ['fire'] }] };
    expect(growthRules({ xp: [0, 2], jobs: { f } })).toEqual([]);
    expect(growthRules({ xp: [0, 2], jobs: { f: { ...f, fight: 'none' } } })).toEqual([
      'growth-fits',
    ]);
    expect(growthRules({ xp: [0, 2, 5], jobs: { f } })).toEqual(['growth-fits']);
    expect(growthRules({ xp: [0, 0], jobs: { f } })).toEqual(['growth-fits']);
  });
});
