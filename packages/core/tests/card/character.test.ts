import { describe, expect, it } from 'vitest';
import {
  abilityLines,
  dealFrom,
  drawCharacter,
  handOf,
  normalizeName,
  profileOf,
  randomName,
  statsOf,
} from '../../src/card/character.ts';
import { fillText } from '../../src/card/character.ts';
import { book, character } from '@cartagraph/schema/tests/fixtures.ts';

const first = () => 0;

describe('キャラクター', () => {
  it('手札は、生まれ・職業・共通のカード', () => {
    expect(handOf(book, character).map((c) => c.id)).toEqual(['push', 'talk', 'peek']);
  });
  it('名前は前後の空白を除いて1〜10文字（見た目の1文字で数える）', () => {
    expect(normalizeName('  リオ ')).toBe('リオ');
    expect(normalizeName('   ')).toBeUndefined();
    expect(normalizeName('👨‍👩‍👧'.repeat(10))).toBe('👨‍👩‍👧'.repeat(10));
    expect(normalizeName('あ'.repeat(11))).toBeUndefined();
  });
  it('名前だけで作ると、生まれと職業はランダムに決まる（#52）', () => {
    expect(drawCharacter(book, 'リオ', () => 0)).toEqual(character);
  });
  it('おまかせの名前は、候補から選ぶ（#52）', () => {
    expect(randomName(book, () => 0.99)).toBe('テラス');
  });
  it('文の {名前}・{生まれ}・{職業} を置き換える', () => {
    expect(fillText('{名前}は{生まれ}の出、職業は{職業}', book, character)).toBe(
      'リオは村の出、職業は剣士',
    );
  });
  it('HP・MP は職業から、能力値は、職業に書いていなければ3（#100）', () => {
    expect(statsOf(book, character)).toEqual({
      abilities: { 筋力: 3, 敏捷: 3, 知力: 3, 魅力: 3, 知覚: 3 },
      hp: 3,
      mp: 0,
      speed: 6,
    });
  });

  it('能力値は、対応する種類といっしょに並べる（#376）', () => {
    expect(abilityLines({ 筋力: 6 })).toEqual([
      { kind: '力わざ', text: '筋力 6（＋2）' },
      { kind: '身のこなし', text: '敏捷 3（＋1）' },
      { kind: '知恵', text: '知力 3（＋1）' },
      { kind: '話術', text: '魅力 3（＋1）' },
      { kind: '観察', text: '知覚 3（＋1）' },
    ]);
  });

  it('子供（#218）は、生まれも職業も持たず、子供のカードと共通のカードで始める', () => {
    const child = { name: 'リオ' };
    expect(handOf(book, child).map((c) => c.id)).toEqual(['push', 'peek']);
    expect(statsOf(book, child)).toMatchObject({ hp: 2, speed: 5 });
    expect(profileOf(book, child)).toBe('農村の子供');
    expect(profileOf(book, character)).toBe('村生まれの剣士');
  });
  it('カードは、重ならずに引く。並びが短ければ、ある分だけ（#132）', () => {
    expect(dealFrom(['a', 'b', 'c'], 2, first)).toEqual(['a', 'b']);
    expect(dealFrom(['a', 'b', 'c'], 2, () => 0.99)).toEqual(['c', 'b']);
    expect(dealFrom(['a'], 2, first)).toEqual(['a']);
  });
});
