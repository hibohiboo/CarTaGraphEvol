import { describe, expect, it } from 'vitest';
import type { Act } from '@cartagraph/schema/game/card.ts';
import type { Dice } from '../../../src/game/dice.ts';
import { advanceToPlayerTurn, pcTurn } from '../../../src/game/battle/turn.ts';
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
const bad = (): Dice => [1, 1];
const of = (b: BattleState, key: string) => b.fighters.find((f) => f.key === key);

describe('ダメージのほかに、技が起こすこと（#416）', () => {
  it('防御はダメージを減らすが、最低1は残る。防御を下げると、そのラウンドだけ通る', () => {
    const b = stateOf(fighter('鍋', 'foe', { armor: 2 }));
    expect(of(damage(b, '鍋', 3).b, '鍋')?.hp).toBe(5);
    expect(of(damage(b, '鍋', 1).b, '鍋')?.hp).toBe(5);
    const loose = hinder(b, '鍋', act({ strip: 1 }));
    expect(loose.lines).toEqual(['鍋に、攻撃が通りやすくなった']);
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
    expect(isUseful(next, mist)).toBe(false);
    expect(support(next, 'イ', mist, next.fighters).lines).toEqual([
      '鼠には、もう効かない',
      '鍋には、もう効かない',
    ]);
  });

  it('灯りは、1つの戦闘で1度だけ使える', () => {
    const light = act({ light: 1 });
    const b = stateOf(fighter('イ', 'pc'));
    expect(isUseful(b, light)).toBe(true);
    expect(isUseful(support(b, 'イ', light, []).b, light)).toBe(false);
  });

  it('見切りは、次の攻撃を1回だけかわす', () => {
    const b = support(stateOf(fighter('セナ', 'pc')), 'セナ', act({ dodge: true }), []).b;
    expect(of(b, 'セナ')?.guarding).toBe(true);
    const first = damage(b, 'セナ', 9);
    expect(first.lines).toEqual(['セナは、攻撃をかわした']);
    expect(of(damage(first.b, 'セナ', 2).b, 'セナ')?.hp).toBe(4);
  });

  it('回数の決まった技は、そのラウンドにはもう出せず、次のラウンドにまた出せる', () => {
    const dodge = act({ id: 'dodge', dodge: true, perRound: 1 });
    const pc = fighter('pc', 'pc', { count: 9 });
    const b = pcTurn(stateOf(pc, fighter('鼠', 'foe')), pc, dodge, 0, bad).b;
    expect(isUseful(b, dodge)).toBe(false);
    expect(isUseful({ ...b, fighters: b.fighters.map(freshened) }, dodge)).toBe(true);
  });

  it('一閃は、防御を無視し、1つの戦闘で1回だけ出せる', () => {
    expect(of(damage(stateOf(fighter('鍋', 'foe', { armor: 2 })), '鍋', 3, true).b, '鍋')?.hp).toBe(
      3,
    );
    const flash = act({ id: 'flash', damage: 3, sure: true, once: true });
    const pc = fighter('pc', 'pc', { count: 9 });
    const b = stateOf(pc, fighter('鍋', 'foe', { hp: 9 }));
    expect(isUseful(b, flash)).toBe(true);
    expect(isUseful(pcTurn(b, pc, flash, 0, bad).b, flash)).toBe(false);
  });

  it('目くらましを受けた敵は、次の攻撃を外す', () => {
    const foe = fighter('鼠', 'foe', { moves: [{ name: 'かみつく', count: 3, damage: 2 }] });
    const b = hinder(stateOf(fighter('pc', 'pc', { count: 0 }), foe), '鼠', act({ blind: true })).b;
    const { b: after, lines } = advanceToPlayerTurn(b);
    expect(lines).toContainEqual({ type: 'notice', text: '鼠の攻撃は、外れた' });
    expect(of(after, 'pc')?.hp).toBe(4);
  });

  it('合図のあと、ほかの仲間の攻撃は、振らずに当たる。刃の印はダメージに足される', () => {
    const [nico, sena] = [fighter('pc', 'pc'), fighter('pc:1', 'pc')];
    const start = stateOf(nico, sena, fighter('鼠', 'foe', { hp: 20, maxHp: 20 }));
    const b = { ...support(start, 'pc', act({ cue: true }), []).b, edge: 1 };
    const hit = act({ damage: 2 });
    expect(of(pcTurn(b, nico, hit, 0, bad).b, '鼠')?.hp).toBe(20);
    expect(pcTurn(b, sena, { ...hit, sure: true }, 0, bad).b.cue).toBe('pc');
    const next = pcTurn(b, sena, hit, 0, bad).b;
    expect(of(next, '鼠')?.hp).toBe(17);
    expect(next.cue).toBeUndefined();
  });

  it('灯りと刃の印は、次のラウンドにも残る', () => {
    const b = {
      ...stateOf(fighter('pc', 'pc', { count: 0 }), fighter('鼠', 'foe', { count: 0 })),
      light: 1,
      edge: 1,
    };
    expect(advanceToPlayerTurn(b).b).toMatchObject({ round: 2, light: 1, edge: 1 });
  });
});
