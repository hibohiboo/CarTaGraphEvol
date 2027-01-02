import { noticesOf } from '../../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { leaderOf } from '../../../src/game/party/members.ts';
import { startAs } from '../../start.ts';
import type { Aim, Foe, Move, Scenario } from '@cartagraph/schema/game/scenario.ts';
import { beat, book, character, ending } from '@cartagraph/schema/tests/fixtures.ts';
import type { Act } from '@cartagraph/schema/game/card.ts';
import { foesOf, openBattle, pcOf, pcsOf, turnOf } from '../../../src/game/battle/battle.ts';
import { advanceToPlayerTurn, pcTurn } from '../../../src/game/battle/turn.ts';
import { battleOf, currentBeat, type Play } from '../../../src/game/play.ts';
import { playAct, playMove } from '../../../src/game/progress/act.ts';
import { playCard } from '../../../src/game/progress/card.ts';
import { beginParty } from '../../../src/game/progress/start.ts';
import type { Dice } from '../../../src/game/dice.ts';
import { boardAtMessage, messagesOf } from '../../../src/game/footprint/messages.ts';
import { trailOf } from '../../../src/game/footprint/trail.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import { checkScenario } from '../../../src/scenario/check.ts';

const fixed = (d: Dice) => (): Dice => d;
const act = (id: string): Act => {
  const a = book.acts[id];
  if (!a) throw new Error(id);
  return a;
};
const goblin = (over: Partial<Foe> = {}): Foe => ({
  id: 'gob',
  name: 'ゴブリン',
  hp: 4,
  speed: 5,
  evade: 7,
  moves: [{ name: '棍棒', count: 3, damage: 1 }],
  ...over,
});

function arena(foes: Foe[] = [goblin()], flee = true): Scenario {
  const go = { id: 'go', name: '進む', kind: '身のこなし' as const, text: '' };
  return {
    id: 'arena',
    title: '戦い',
    summary: '',
    kind: 'exam',
    start: 'a',
    companions: {
      mina: {
        name: 'ミナ',
        text: '',
        battle: { hp: 5, speed: 4, moves: [{ name: '光の矢', count: 4, damage: 2 }] },
      },
    },
    beats: {
      a: beat({
        title: 'はじめ',
        situation: ['入口'],
        sceneCards: [{ card: go, outcome: { text: ['進んだ'], to: 'fight', from: 'seed' } }],
      }),
      fight: beat({
        title: '戦闘',
        situation: ['ゴブリンがいる'],
        battle: { foes, win: 'w', lose: 'l', ...(flee ? { flee: 'f' } : {}) },
      }),
      w: ending(),
      l: ending(),
      f: ending(),
    },
  };
}
const stats = { abilities: { 筋力: 3 }, hp: 3, mp: 2, speed: 6 };
const toFight = (s = arena(), st = stats) => {
  const start = startAs(s, character, st);
  const go = currentBeat(start).sceneCards[0]?.card;
  if (!go) throw new Error('go');
  return playCard(start, go);
};

const orderErrors = (moves: Move[]) =>
  checkScenario(arena([goblin({ moves })]), book).filter((p) => p.rule === 'plain-move-last');

const lookErrors = (foe: Parameters<typeof goblin>[0]) =>
  checkScenario(arena([goblin(foe)]), book).filter((p) => p.rule === 'guarded-foe-look');

/** いちばん HP の多い人・少ない人・攻撃した人のうち、敵に打たれた人 */
const struck = (aim?: Aim) => {
  const foe = goblin({ hp: 30, speed: 5, ...(aim ? { aim } : {}) });
  const heroes = [
    { name: 'タフ', hp: 9, maxHp: 9, speed: 1 },
    { name: 'ヨワ', hp: 2, maxHp: 9, speed: 1 },
    { name: 'ハヤ', hp: 5, maxHp: 9, speed: 6 },
  ];
  const b = openBattle({ foes: [foe], win: 'w', lose: 'l' }, heroes, []);
  const pc = pcsOf(b)[2];
  if (!pc) throw new Error('pc');
  const after = pcTurn(b, pc, { ...act('hit'), count: 6 }, 0, fixed([1, 1])).b;
  const moved = advanceToPlayerTurn(after).b;
  return pcsOf(moved).flatMap((f, n) => (f.hp < (heroes[n]?.hp ?? 0) ? [f.name] : []));
};

describe('戦闘（#102）', () => {
  it('受けるダメージが減る敵には、見た目を書く（#462）', () => {
    expect(lookErrors({ guard: 1 })).toHaveLength(1);
    expect(lookErrors({ guard: 1, look: '厚い革を着ている。' })).toEqual([]);
    expect(lookErrors({})).toEqual([]);
  });
  it('戦闘のシーンに入ると戦闘が始まり、速い冒険者の手番から', () => {
    const play = toFight();
    expect(play.beatId).toBe('fight');
    expect(battleOf(play)?.round).toBe(1);
    expect(noticesOf(play)[0]).toBe('戦闘開始');
  });
  it('2d6＋能力値が回避以上なら当たる。カウントの大きい敵が、次に打ち返す', () => {
    const play = playAct(toFight(), act('hit'), undefined, fixed([3, 3]));
    const b = battleOf(play);
    if (!b) throw new Error('battle');
    expect(foesOf(b)[0]?.hp).toBe(2);
    expect(leaderOf(play.party).hp).toBe(2);
    expect(pcOf(b).count).toBe(3);
    expect(play.footprints.at(-1)?.declared).toEqual({ do: 'act', id: 'hit', dice: [3, 3] });
  });
  it('回避に届かなければ外れる', () => {
    const play = playAct(toFight(), act('hit'), undefined, fixed([1, 1]));
    expect(foesOf(board(play))[0]?.hp).toBe(4);
  });
  it('敵がみな倒れたら勝ちの行き先へ', () => {
    const play = playAct(toFight(arena([goblin({ hp: 2 })])), act('hit'), undefined, fixed([6, 6]));
    expect(play.beatId).toBe('w');
    expect(battleOf(play)).toBeUndefined();
    expect(noticesOf(play).at(-1)).toBe('戦いに勝った');
  });
  it('冒険者が倒れたら負けの行き先へ', () => {
    const play = playAct(
      toFight(arena(), { ...stats, hp: 1 }),
      act('hit'),
      undefined,
      fixed([1, 1]),
    );
    expect(play.beatId).toBe('l');
    expect(leaderOf(play.party).hp).toBe(0);
  });
  it('速い敵は、冒険者より先に手番を取る', () => {
    const play = toFight(arena([goblin({ speed: 9 })]));
    expect(leaderOf(play.party).hp).toBe(2);
  });
  it('魔法は MP を払う。足りなければ出せない', () => {
    const fired = playAct(toFight(), act('fire'), undefined, fixed([6, 6]));
    expect(leaderOf(fired.party).mp).toBe(1);
    const none = toFight(arena(), { ...stats, mp: 0 });
    expect(playAct(none, act('fire'), undefined, fixed([6, 6]))).toBe(none);
  });
  it('全体の魔法は、振らずに敵の全員に当たる', () => {
    const two = [goblin({ hp: 5 }), goblin({ id: 'gob2', hp: 5 })];
    const play = playAct(toFight(arena(two), { ...stats, hp: 9 }), act('storm'));
    expect(foesOf(board(play)).map((f) => f.hp)).toEqual([2, 2]);
    expect(leaderOf(play.party).mp).toBe(0);
  });
  it('技は HP を払う。払うと倒れるなら出せない', () => {
    const play = playAct(toFight(), act('smash'), undefined, fixed([6, 6]));
    expect(play.beatId).toBe('w');
    expect(leaderOf(play.party).hp).toBe(2);
    const weak = toFight(arena(), { ...stats, hp: 1 });
    expect(playAct(weak, act('smash'), undefined, fixed([6, 6]))).toBe(weak);
  });
  it('逃げた行き先があれば逃げられる。無ければ逃げられない', () => {
    const fled = playAct(toFight(), 'flee');
    expect(fled.beatId).toBe('f');
    expect(noticesOf(fled)).toHaveLength(1);
    const stuck = toFight(arena([goblin()], false));
    expect(playAct(stuck, 'flee')).toBe(stuck);
  });
  it('戦う仲間は自分で動き、いちばん HP の少ない敵を狙う。敵は、いちばん HP の多い相手を狙う', () => {
    const s = arena([goblin({ hp: 6 }), goblin({ id: 'gob2', hp: 3 })]);
    if (s.beats.a) {
      s.beats.a.deal = [
        {
          group: '仲間',
          companion: 'mina',
          card: { id: 'm', name: 'ミナ', kind: '知恵', text: '' },
        },
      ];
    }
    const play = playAct(toFight(s), act('hit'), 'foe:0', fixed([1, 1]));
    const b = battleOf(play);
    if (!b) throw new Error('battle');
    expect(b.fighters.map((f) => [f.key, f.hp])).toEqual([
      ['pc', 3],
      ['ally:mina', 3],
      ['foe:0', 6],
      ['foe:1', 1],
    ]);
  });
  it('何回に1回だけの行動は、その番に出し、予告があれば先に知らせる（#455）', () => {
    const bite = { name: 'かむ', count: 3, damage: 2, every: 2, sign: '口を開けた' };
    const club = { name: '棍棒', count: 3, damage: 0 };
    const s = arena([goblin({ hp: 30, speed: 9, moves: [bite, club] })]);
    const start = toFight(s);
    expect(noticesOf(start).filter((n) => /！$|口を/.test(n))).toEqual([
      'ゴブリンの棍棒！',
      '口を開けた',
    ]);
    const next = playAct(start, act('hit'), 'foe:0', fixed([1, 1]));
    expect(noticesOf(next).filter((n) => /ゴブリンの|口を/.test(n))).toContain('ゴブリンのかむ！');
  });
  it('狙い方は敵ごとに違い、last は攻撃してきた人、weak は HP の少ない人を狙う（#455）', () => {
    expect([struck(), struck('weak'), struck('last')]).toEqual([['タフ'], ['ヨワ'], ['ハヤ']]);
  });
  it('いつでも出せる行動を、いちばん下に1つだけ書いていなければ、検査で見つける（#455）', () => {
    const plain = { name: '棍棒', count: 3, damage: 1 };
    const rare = { name: 'かむ', count: 3, damage: 2, every: 2 };
    expect(orderErrors([rare, plain])).toEqual([]);
    for (const moves of [[plain, rare], [rare], [plain, plain]])
      expect(orderErrors(moves)).toHaveLength(1);
  });
  it('指示する仲間は、手番が来たら行動と狙いを選ぶ。かばうと、敵はその仲間を狙う（#109）', () => {
    const s = arena([goblin({ hp: 9, speed: 3 })]);
    s.companions = {
      gil: {
        name: 'ギル',
        text: '',
        command: true,
        battle: {
          hp: 6,
          speed: 5,
          moves: [
            { name: 'かばう', count: 4, damage: 0, guard: true },
            { name: '打つ', count: 3, damage: 2 },
          ],
        },
      },
    };
    if (s.beats.a) {
      s.beats.a.deal = [
        {
          group: '仲間',
          companion: 'gil',
          card: { id: 'g', name: 'ギル', kind: '力わざ', text: '' },
        },
      ];
    }
    const hit = playAct(toFight(s), act('hit'), undefined, fixed([1, 1]));
    const b = battleOf(hit);
    if (!b) throw new Error('battle');
    expect(turnOf(b)?.key).toBe('ally:gil');
    expect(playAct(hit, act('hit'), undefined, fixed([6, 6]))).toBe(hit);
    const guarded = playMove(hit, 'gil', 'かばう');
    expect(noticesOf(guarded)).toContain('ギルは仲間をかばっている');
    expect(guarded.footprints.at(-1)?.declared).toEqual({ do: 'move', by: 'gil', name: 'かばう' });
    const next = playAct(guarded, act('hit'), undefined, fixed([1, 1]));
    expect(noticesOf(next)).toContain('ギルに1のダメージ');
    expect(leaderOf(next.party).hp).toBe(3);
    const again = replay(s, book, reportState(next));
    expect(battleOf(again)).toEqual(battleOf(next));
    const fight = trailOf(next, book).find((x) => x.battle);
    expect(fight?.battle?.rounds.flatMap((r) => r.lines)).toContain('ギルのかばう！');
  });
  it('気づきの状態から、戦闘の行動も作り直せる', () => {
    const play = playAct(toFight(), act('hit'), undefined, fixed([3, 3]));
    const again = replay(arena(), book, reportState(play));
    expect(battleOf(again)?.fighters.map((f) => f.hp)).toEqual(
      battleOf(play)?.fighters.map((f) => f.hp),
    );
  });
  it('整ったシナリオは問題なし。勝敗の行き先が無い、戦闘のシーンにカードがある、は止まる', () => {
    expect(checkScenario(arena(), book)).toEqual([]);
    const s = arena();
    const fight = s.beats.fight;
    if (!fight?.battle) throw new Error('fight');
    fight.battle.win = 'nowhere';
    fight.byKind.力わざ = { text: [''], from: 'seed' };
    expect(checkScenario(s, book).map((p) => p.rule)).toEqual(
      expect.arrayContaining(['target-exists', 'battle-has-no-cards']),
    );
  });
});

describe('知らせを読んだところまでのボード（#115）', () => {
  it('戦闘に入ったときは、「戦闘開始」を読むまでボードを出さない', () => {
    const play = toFight();
    const start = messagesOf(play).length - noticesOf(play).length;
    expect(boardAtMessage(play, start - 1)).toBeUndefined();
    expect(boardAtMessage(play, start)?.round).toBe(1);
  });
  it('ダメージは、その知らせを読むまでボードに出ない', () => {
    const play = playAct(toFight(), act('hit'), undefined, fixed([3, 3]));
    const hit = noticesOf(play).findIndex((l) => l.startsWith('ゴブリンに'));
    const hpAt = (at: number) => {
      const b = boardAtMessage(play, at);
      return b && foesOf(b)[0]?.hp;
    };
    expect(hpAt(0)).toBe(4);
    expect(hpAt(hit - 1)).toBe(4);
    expect(hpAt(hit)).toBe(2);
    expect(boardAtMessage(play, noticesOf(play).length - 1)).toEqual(battleOf(play));
  });
  it('勝ってシーンを移っても、知らせを読み終えるまでボードを出す', () => {
    const play = playAct(toFight(arena([goblin({ hp: 2 })])), act('hit'), undefined, fixed([6, 6]));
    const b = boardAtMessage(play, noticesOf(play).length - 1);
    expect(battleOf(play)).toBeUndefined();
    expect(b?.fighters.find((f) => f.side === 'foe')?.hp).toBe(0);
  });
});

const board = (p: Play) => {
  const b = battleOf(p);
  if (!b) throw new Error('戦闘ではない');
  return b;
};

describe('パーティーで戦う（#147）', () => {
  const terasu = { name: 'テラス', origin: 'o', job: 'f' };
  const together = (s: Scenario) => {
    const start = beginParty({ ...s, party: { min: 2, max: 2 } }, book, [character, terasu]);
    const go = currentBeat(start).sceneCards[0]?.card;
    if (!go) throw new Error('go');
    return playCard(start, go);
  };
  it('冒険者はみな戦い、だれの手番でも、遊ぶ人が技を選ぶ', () => {
    const play = together(arena());
    expect(pcsOf(board(play)).map((f) => f.key)).toEqual(['pc', 'pc:1']);
    expect(turnOf(board(play))?.key).toBe('pc');
    const first = playAct(play, act('hit'), undefined, fixed([6, 6]));
    expect(noticesOf(first)[0]).toBe('リオの殴る！');
    expect(turnOf(board(first))?.key).toBe('pc:1');
    const second = playAct(first, act('hit'), undefined, fixed([6, 6]));
    expect(noticesOf(second)[0]).toBe('テラスの殴る！');
    expect(second.beatId).toBe('w');
    expect(replay(second.scenario, book, reportState(second)).beatId).toBe('w');
  });
  it('倒れた人に手番は来ず、全員が倒れたら負け', () => {
    const axe = goblin({ speed: 9, moves: [{ name: '斧', count: 3, damage: 5 }] });
    const play = together(arena([axe]));
    expect([leaderOf(play.party).hp, play.party[1]?.hp]).toEqual([-2, 3]);
    expect(turnOf(board(play))?.key).toBe('pc:1');
    expect(playAct(play, act('hit'), undefined, fixed([1, 1])).beatId).toBe('l');
  });
});
