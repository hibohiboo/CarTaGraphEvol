import { describe, expect, it } from 'vitest';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import {
  isNewBeatId,
  keepOrder,
  linesOf,
  newCardId,
  newFoeId,
  setOptional,
  withBeat,
} from '../../src/scenario/write.ts';
import type { Outcome } from '../../src/scenario/types.ts';

describe('「シナリオ編集」で直す（#168）', () => {
  it('直したものを、元の JSON のキーの並びにそろえる。消したキーは消え、足したキーは1つ前のキーの後ろに入る', () => {
    const raw = { b: 1, a: { y: [1, { q: 1, p: 2 }], x: 2 }, gone: true };
    const next = { a: { x: 3, y: [1, { p: 2, q: 5 }] }, b: 1, added: 'new' };
    expect(JSON.stringify(keepOrder(raw, next))).toBe(
      JSON.stringify({ b: 1, added: 'new', a: { y: [1, { q: 5, p: 2 }], x: 3 } }),
    );
    expect(Object.keys(keepOrder({ b: 1 }, { first: 0, b: 1 }) ?? {})).toEqual(['first', 'b']);
  });
  it('書いていない項目は、キーごと消す', () => {
    const o: Outcome = { text: ['a'], from: 'seed', to: 'b' };
    expect(setOptional(o, 'to', undefined)).toEqual({ text: ['a'], from: 'seed' });
    expect('to' in setOptional(o, 'to', undefined)).toBe(false);
    expect(setOptional(o, 'to', 'c').to).toBe('c');
  });
  it('書く欄の文は、1行が1段落。空の行と前後の空白は捨てる', () => {
    expect(linesOf(' 一つめ \n\n二つめ\n')).toEqual(['一つめ', '二つめ']);
  });
  it('新しいシーンの id は、英小文字で始まる英小文字・数字・ハイフンで、まだ無いもの', () => {
    const s = scenario();
    expect(isNewBeatId(s, 'gate-2')).toBe(true);
    expect(isNewBeatId(s, 'a')).toBe(false);
    expect(isNewBeatId(s, 'Gate')).toBe(false);
    expect(isNewBeatId(s, '2nd')).toBe(false);
  });
  it('行動カードの新しい id は、シーンの id と、まだ使っていない番号', () => {
    const s = scenario();
    expect(newCardId(s, 'a')).toBe('a-1');
    const a = s.beats.a;
    if (!a) throw new Error('a');
    const used = withBeat(s, 'a', {
      ...a,
      sceneCards: [
        {
          card: { id: 'a-1', name: '', kind: '力わざ', text: '' },
          outcome: { text: [], from: 'seed' },
        },
      ],
    });
    expect(newCardId(used, 'a')).toBe('a-2');
  });
  it('配るカード・手に入れるカードの id とも重ならないカードの id にする', () => {
    const s = scenario();
    const a = s.beats.a;
    if (!a) throw new Error('a');
    const dealt = withBeat(s, 'a', {
      ...a,
      deal: [{ group: '持ち物', card: { id: 'a-1', name: '', kind: '力わざ', text: '' } }],
    });
    expect(newCardId(dealt, 'a')).toBe('a-2');
  });
  it('敵の id は、その戦闘の敵と重ならない foe-番号', () => {
    const foe = { id: 'foe-1', name: '', hp: 1, speed: 1, evade: 7, moves: [] };
    expect(newFoeId([])).toBe('foe-1');
    expect(newFoeId([foe])).toBe('foe-2');
  });
});
