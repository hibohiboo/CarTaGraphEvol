import { describe, expect, it } from 'vitest';
import {
  draftWorldPr,
  isWorldChanged,
  newWorldCard,
  rebase,
  tagsFrom,
  withCard,
  withLink,
  withoutCard,
  worldChangesOf,
} from '../../src/world/edit.ts';
import type { World, WorldCard, WorldLink } from '../../src/world/world.ts';

const card = (id: string, text = ''): WorldCard => ({
  id,
  kind: 'place',
  name: id,
  text,
  tags: [],
});
const link = (from: string, to: string, text: string): WorldLink => ({ from, to, text });
const ab = link('a', 'b', 'となり');
const base: World = { cards: [card('a'), card('b')], links: [ab] };

describe('世界観カードを直す（#225）', () => {
  it('別々に足したカードは、どちらも残る。新しいカードには、未定の印が付く', () => {
    const [mine, theirs] = [newWorldCard('0123456789'), newWorldCard('abcdefghij')];
    expect(mine).toMatchObject({ id: 'card-01234567', seed: true });
    const next = rebase(base, withCard(base, mine), withCard(base, theirs));
    expect(next.cards.map((c) => c.id)).toEqual(['a', 'b', theirs.id, mine.id]);
  });
  it('名前を消しているあいだは、前の名前で知らせる', () => {
    const blank = withCard(base, { ...card('a'), name: '' });
    expect(worldChangesOf(base, blank).cards).toEqual(['a']);
  });
  it('カードを消すと、そのカードへのつながりも消える', () => {
    expect(withoutCard(base, 'b')).toEqual({ cards: [card('a')], links: [] });
  });
  it('カードを消すと、中にあったカードは1つ外へ移る（#269）', () => {
    const inside = (id: string, home: string) => ({ ...card(id), in: home });
    const w = { cards: [card('a'), inside('b', 'a'), inside('c', 'b')], links: [] };
    expect(withoutCard(w, 'b').cards).toEqual([card('a'), inside('c', 'a')]);
    expect(withoutCard(w, 'a').cards).toEqual([card('b'), inside('c', 'b')]);
  });
  it('入っている先・くわしく・秘密は、当て直しても残り、消せば項目ごと消える（#269）', () => {
    const more = { in: 'b', more: 'くわしい話', secret: 'じつは' };
    const mine = withCard(base, { ...card('a'), ...more });
    expect(rebase(base, mine, base).cards[0]).toEqual({ ...card('a'), ...more });
    const [a] = mine.cards;
    if (!a) throw new Error('カードがありません');
    const back = withCard(mine, { ...a, in: undefined, more: '', secret: ' ' });
    expect(isWorldChanged(worldChangesOf(base, back))).toBe(false);
  });
  it('つながりを差し替えるか、消す', () => {
    const next = link('a', 'b', '遠い');
    expect(withLink(base, ab, next).links).toEqual([next]);
    expect(withLink(base, ab, undefined).links).toEqual([]);
  });
  it('タグは、区切りで分け、重ねない', () => {
    expect(tagsFrom('農村、子供 農村・,')).toEqual(['農村', '子供']);
  });
  it('直しているあいだに main が変わっても、どちらの直しも残る', () => {
    const mine = withLink(withCard(base, card('a', '直した')), ab, link('a', 'b', '遠い'));
    const now: World = {
      cards: [card('a'), card('b', 'main で直した'), card('c')],
      links: [ab, link('b', 'c', '道')],
    };
    expect(rebase(base, mine, now)).toEqual({
      cards: [card('a', '直した'), card('b', 'main で直した'), card('c')],
      links: [link('b', 'c', '道'), link('a', 'b', '遠い')],
    });
    // 自分の直しがそのまま main に入っていれば、直したところは無くなる
    expect(isWorldChanged(worldChangesOf(mine, rebase(base, mine, mine)))).toBe(false);
  });
  it('同じカードをどちらも直していたら、直した項目だけを当てる（#234）', () => {
    const mine = withCard(base, { ...card('a', '直した'), seed: true });
    const now = withCard(base, { ...card('a'), kind: 'object', tags: ['動物'] });
    expect(rebase(base, mine, now).cards[0]).toEqual({
      ...card('a', '直した'),
      kind: 'object',
      tags: ['動物'],
      seed: true,
    });
  });
  it('欲しいものは、当て直しても残り、消せば項目ごと消える（#239）', () => {
    const [a] = base.cards;
    if (!a) throw new Error('カードがありません');
    const mine = withCard(base, { ...a, want: '認められたい' });
    expect(rebase(base, mine, base)).toEqual(mine);
    // main に入ったあとの当て直しでも、順が違うだけで「直した」と数えない
    expect(isWorldChanged(worldChangesOf(mine, rebase(base, mine, mine)))).toBe(false);
    const back = withCard(mine, { ...a, want: '' });
    expect(isWorldChanged(worldChangesOf(base, back))).toBe(false);
    // 別の人が欲しいものを書いていたら、ひとことだけ直しても消さない
    expect(rebase(base, withCard(base, { ...a, text: '直した' }), mine).cards[0]).toMatchObject({
      text: '直した',
      want: '認められたい',
    });
  });
  it('見た目と癖は、当て直しても残る（#301）', () => {
    const [a] = base.cards;
    if (!a) throw new Error('カードがありません');
    const mine = withCard(base, { ...a, look: '背が高い', habit: '早口' });
    expect(rebase(base, mine, base).cards[0]).toMatchObject({ look: '背が高い', habit: '早口' });
  });
  it('PR の本文に、直したカードとつながりが並ぶ', () => {
    const after = withoutCard(withCard(base, card('c')), 'b');
    expect(draftWorldPr(worldChangesOf(base, after)).body.split('\n')).toEqual([
      'アプリの「世界観」から作った PR（#225）。',
      '',
      '足した・直したカード：',
      '- c',
      '',
      '消したカード：',
      '- b',
      '',
      '変わったつながり：',
      '- （前）a → b：となり',
    ]);
  });
});
