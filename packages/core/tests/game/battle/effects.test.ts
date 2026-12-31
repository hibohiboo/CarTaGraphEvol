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
    const b = support(stateOf(fighter('セナ', 'pc')), 'セナ', act({ ward: 3 })).b;
    expect(of(b, 'セナ')).toMatchObject({ guarding: true, ward: 3 });
    const first = damage(b, 'セナ', 2);
    expect(first.lines).toEqual(['セナは、攻撃を受け流した']);
    expect(of(first.b, 'セナ')?.hp).toBe(6);
    expect(of(damage(first.b, 'セナ', 2).b, 'セナ')?.hp).toBe(4);
  });

  it('癒やしの術は、いちばん傷の深い仲間を治す。だれも傷ついていなければ、出せない', () => {
    const heal = act({ heal: 3 });
    const b = stateOf(fighter('ガ', 'pc', { hp: 5 }), fighter('ニ', 'pc', { hp: -1 }));
    const { b: next, lines } = support(b, 'ガ', heal);
    expect(of(next, 'ニ')?.hp).toBe(2);
    expect(of(next, 'ニ')?.count).toBe(0);
    expect(lines).toContain('ニは起き上がった');
    const light = support(stateOf(fighter('ガ', 'pc', { hp: 5 })), 'ガ', heal).b;
    expect(of(light, 'ガ')).toMatchObject({ hp: 6, count: 5 });
    expect(isUseful(b, heal)).toBe(true);
    expect(isUseful(stateOf(fighter('ガ', 'pc')), heal)).toBe(false);
  });

  it('灯りは、1つの戦闘で1度だけ使える', () => {
    const light = act({ light: 1 });
    const b = stateOf(fighter('イ', 'pc'));
    expect(isUseful(b, light)).toBe(true);
    expect(isUseful(support(b, 'イ', light).b, light)).toBe(false);
  });
});
