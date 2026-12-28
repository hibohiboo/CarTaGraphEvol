import { describe, expect, it } from 'vitest';
import { noteOf, type Seen } from '../../scripts/playtest/note.ts';

const seen = (more: Partial<Seen>): Seen => ({
  title: '台所',
  messages: [],
  lines: ['台所', 'ポヨがいる'],
  cards: ['ほうき'],
  narrowed: false,
  errors: [],
  ...more,
});

describe('通しで遊んだ1手の書き出し（#295）', () => {
  it('前の手から変わった文だけを書く', () => {
    const now = seen({ lines: ['台所', '床が光っている'] });
    expect(noteOf('ほうき', now, seen({}))).toBe(
      '▶ ほうき → 台所\n  変わった文：床が光っている\n  出せるカード：ほうき',
    );
  });
  it('手札がしぼられていることと、エラーを知らせる', () => {
    const note = noteOf(
      '見る',
      seen({ narrowed: true, errors: ['x is not a function'] }),
      seen({}),
    );
    expect(note).toContain('手札がしぼられている');
    expect(note).toContain('エラー：x is not a function');
  });
});
