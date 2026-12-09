import { describe, expect, it } from 'vitest';
import { drawCharacter, handOf, normalizeName, randomName } from '../../src/card/character.ts';
import { fillText } from '../../src/game/play.ts';
import { book, character } from '@cartagraph/schema/tests/fixtures.ts';

describe('キャラクター', () => {
  it('手札は、生まれ・得意・共通の札', () => {
    expect(handOf(book, character).map((c) => c.id)).toEqual(['push', 'talk', 'peek']);
  });
  it('名前は前後の空白を除いて1〜10文字（見た目の1文字で数える）', () => {
    expect(normalizeName('  リオ ')).toBe('リオ');
    expect(normalizeName('   ')).toBeUndefined();
    expect(normalizeName('👨‍👩‍👧'.repeat(10))).toBe('👨‍👩‍👧'.repeat(10));
    expect(normalizeName('あ'.repeat(11))).toBeUndefined();
  });
  it('名前だけで作ると、生まれと得意はランダムに決まる（#52）', () => {
    expect(drawCharacter(book, 'リオ', () => 0)).toEqual(character);
  });
  it('おまかせの名前は、候補から選ぶ（#52）', () => {
    expect(randomName(book, () => 0.99)).toBe('テラス');
  });
  it('文の {名前}・{生まれ}・{得意} を置き換える', () => {
    expect(fillText('{名前}は{生まれ}の出、得意は{得意}', book, character)).toBe(
      'リオは村の出、得意は歌',
    );
  });
});
