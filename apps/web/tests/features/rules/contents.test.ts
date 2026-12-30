import { describe, expect, it } from 'vitest';
import {
  contents,
  gmContents,
  titleOf,
  type Section,
} from '../../../src/features/rules/contents.ts';

const ids = (list: Section[]): string[] => list.flatMap((s) => [s.id, ...ids(s.children ?? [])]);

describe('ルールの目次（#62）', () => {
  it('見出しの id は重ならない', () => {
    const all = ids([...contents, gmContents]);
    expect(new Set(all).size).toBe(all.length);
  });
  it('部は、遊ぶ人へ・シナリオを書く人への順。開発向けの付録は置かない（#167）', () => {
    expect(contents.map((s) => s.title)).toEqual(['遊ぶ人へ', 'シナリオを書く人へ']);
  });
  it('目次に無い見出しは引けない', () => {
    expect(() => titleOf('nothing')).toThrow();
  });
});
