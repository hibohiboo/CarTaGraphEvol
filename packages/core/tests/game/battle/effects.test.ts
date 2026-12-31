import { describe, expect, it } from 'vitest';
import type { Act } from '@cartagraph/schema/game/card.ts';
import type { BattleState, Fighter } from '../../../src/game/battle/battle.ts';
import {
  damage,
  freshened,
  guardOf,
  hinder,
  isUseful,
  support,
} from '../../../src/game/battle/effects.ts';

const fighter = (key: string, side: 'pc' | 'foe', over: Partial<Fighter> = {}): Fighter => ({
  key,
  side,
  name: key,
  hp: 6,
  maxHp: 6,
  speed: 5,
  count: 5,
  evade: 7,
  moves: [],
  usedMoves: [],
  ...over,
});
const stateOf = (...fighters: Fighter[]): BattleState => ({ round: 1, fighters });
const act = (over: Partial<Act>): Act => ({
  id: 'x',
  name: '技',
  kind: '知恵',
  text: '',
  count: 3,
  damage: 0,
  ...over,
});
const of = (b: BattleState, key: string) => b.fighters.find((f) => f.key === key);

describe('ダメージのほかに、技が起こすこと（#416）', () => {
  it('守りはダメージを減らすが、最低1は残る。守りを下げると、そのラウンドだけ通る', () => {
    const b = stateOf(fighter('鍋', 'foe', { armor: 2 }));
    expect(of(damage(b, '鍋', 3).b, '鍋')?.hp).toBe(5);
    expect(of(damage(b, '鍋', 1).b, '鍋')?.hp).toBe(5);
    const loose = hinder(b, '鍋', act({ strip: 1 }));
    expect(loose.lines).toEqual(['鍋の守りが下がった']);
    const pot = of(loose.b, '鍋');
    expect(pot && [guardOf(pot), guardOf(freshened(pot))]).toEqual([1, 2]);
    expect(of(damage(loose.b, '鍋', 3).b, '鍋')?.hp).toBe(4);
  });

  it('足止めは、敵のカウントを下げる。動き終えた敵なら、次のラウンドで遅れる', () => {
    const slow = act({ slow: 3 });
    expect(of(hinder(stateOf(fighter('鼠', 'foe')), '鼠', slow).b, '鼠')?.count).toBe(2);
    const done = of(hinder(stateOf(fighter('鼠', 'foe', { count: 0 })), '鼠', slow).b, '鼠');
    expect(done && freshened(done).count).toBe(2);
  });

  it('引きつけは敵を引きつけ、次の1回だけダメージを減らす', () => {
    const b = support(stateOf(fighter('セナ', 'pc')), 'セナ', act({ ward: 3 }), []).b;
    expect(of(b, 'セナ')).toMatchObject({ guarding: true, ward: 3 });
    const first = damage(b, 'セナ', 2);
    expect(first.lines).toEqual(['セナは、攻撃を受け流した']);
    expect(of(first.b, 'セナ')?.hp).toBe(6);
    expect(of(damage(first.b, 'セナ', 2).b, 'セナ')?.hp).toBe(4);
  });

  it('ダメージの無い足止めは、ねらった敵すべてを遅らせる', () => {
    const b = stateOf(fighter('鼠', 'foe'), fighter('鍋', 'foe', { count: 0 }));
    const mist = act({ slow: 2, all: true });
    const { b: next, lines } = support(b, 'イ', mist, b.fighters);
    expect([of(next, '鼠')?.count, of(next, '鍋')?.late]).toEqual([3, 2]);
    expect(lines).toEqual(['鼠の動きがにぶった', '鍋の動きがにぶった']);
    expect(isUseful(next, mist)).toBe(true);
    const done = stateOf(fighter('鍋', 'foe', { count: 0, late: 2 }));
    expect(isUseful(done, mist)).toBe(false);
  });

  it('灯りは、1つの戦闘で1度だけ使える', () => {
    const light = act({ light: 1 });
    const b = stateOf(fighter('イ', 'pc'));
    expect(isUseful(b, light)).toBe(true);
    expect(isUseful(support(b, 'イ', light, []).b, light)).toBe(false);
  });
});
