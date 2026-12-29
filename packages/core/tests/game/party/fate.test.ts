import { describe, expect, it } from 'vitest';
import escortJson from '../../../../../scenarios/escort.json';
import wolvesJson from '../../../../../scenarios/wolves.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Scenario } from '../../../src/scenario/types.ts';
import { fateOf, isDead } from '../../../src/game/party/fate.ts';
import { leaderOf, partyHand, newMember } from '../../../src/game/party/members.ts';
import { beginParty } from '../../../src/game/progress/start.ts';
import { playFate } from '../../../src/game/progress/fate.ts';
import { trialOf, currentBeat, type Play } from '../../../src/game/play.ts';
import { playAct } from '../../../src/game/progress/act.ts';
import { playEquip } from '../../../src/game/progress/equip.ts';
import { messagesOf } from '../../../src/game/footprint/messages.ts';
import { trailOf } from '../../../src/game/footprint/trail.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import { factsOf } from '../../../src/scenario/facts.ts';
import { checkScenario } from '../../../src/scenario/check.ts';
import { book, character as rio, put } from '../../cave.ts';

const mio = { name: 'ミオ', origin: 'mountain', job: 'warrior' };
const wolves = parseScenario(wolvesJson);
const escort = parseScenario(escortJson);
const roll = (p: Play, a: number, b: number) => playFate(p, () => [a, b]);

/** 速い敵なら、冒険者の手番の前に全員を倒す */
function withFoe(s: Scenario, beat: string, foe: { hp: number; speed: number; damage: number }) {
  const next = structuredClone(s);
  const battle = next.beats[beat]?.battle;
  if (!battle) throw new Error('戦闘がありません');
  const { hp, speed, damage } = foe;
  battle.foes = [
    { id: 'x', name: '敵', hp, speed, evade: 2, moves: [{ name: '一撃', count: 1, damage }] },
  ];
  return next;
}
const deadlyWolves = withFoe(wolves, 'den', { hp: 9, speed: 30, damage: 9 });
const fallen = (s = deadlyWolves) => put(put(beginParty(s, book, [rio]), 'accept'), 'follow');

describe('生死判定（#209）', () => {
  it('要る目は、マイナスの量だけ上がり、得たカードの枚数÷3（切り上げ）を足す', () => {
    const features = ['a', 'b', 'c'].map(
      (id) => ({ id, name: id, kind: '力わざ', text: '' }) as const,
    );
    const m = newMember(book, { ...rio, features });
    expect(fateOf({ ...m, hp: 0 })).toEqual({ minus: 0, bonus: 1, needs: 5 });
    const one = newMember(book, { ...rio, features: features.slice(0, 1) });
    expect(fateOf({ ...one, hp: 0 }).bonus).toBe(1);
    expect(fateOf({ ...newMember(book, rio), hp: 0 }).bonus).toBe(0);
    expect(fateOf({ ...m, hp: -2 })).toEqual({ minus: 2, bonus: 1, needs: 7 });
  });
  it('倒れたら、次のシーンへ進む前に待つ。助かれば、いつもの負けのシーンへ進む', () => {
    const p = fallen();
    expect(p.beatId).toBe('den');
    expect(trialOf(p)).toBeDefined();
    const saved = roll(p, 6, 6);
    expect([saved.beatId, trialOf(saved)]).toEqual(['saved', undefined]);
  });
  it('失敗したら1回だけ振り直せる。また失敗すると亡くなり、全滅のシーンへ進む', () => {
    const wait = roll(fallen(), 1, 1);
    expect(trialOf(wait)?.failed).toEqual([1, 1]);
    expect(roll(wait, 6, 6).beatId).toBe('saved');
    const dead = roll(wait, 1, 1);
    expect(dead.beatId).toBe('mourned');
    expect(dead.party.map(isDead)).toEqual([true]);
    expect(messagesOf(dead).at(-1)?.text).toContain('息を引き取った');
  });
  it('判定を待つあいだは、カードを出すことも装備を替えることもできない', () => {
    const p = fallen();
    expect(put(p, 'strike')).toBe(p);
    expect(playEquip(p, leaderOf(p.party).gear[0]?.id ?? '', false)).toBe(p);
  });
  it('命の危険が無ければ、判定をしない', () => {
    const { deadly: _, ...safe } = deadlyWolves;
    expect(fallen(safe).beatId).toBe('saved');
  });
  it('足跡に残り、気づきの状態から同じところを作り直せる', () => {
    const p = roll(roll(fallen(), 1, 1), 1, 1);
    const den = trailOf(p, book).find((s) => s.beatId === 'den');
    expect(den?.battle?.end).toBe('lose');
    expect(den?.fates).toHaveLength(4);
    expect(trailOf(p, book).at(-1)?.beatId).toBe('mourned');
    const again = replay(p.scenario, book, reportState(p));
    expect([again.beatId, again.party.map(isDead)]).toEqual(['mourned', [true]]);
  });
});

const fallenAtBridge = () => {
  const s = withFoe(escort, 'ambush', { hp: 1, speed: 1, damage: 1 });
  const failure = s.beats['bridge']?.sceneCards[0]?.outcome.roll?.failure;
  if (!failure) throw new Error('橋の判定がありません');
  failure.hurt = 9;
  delete failure.hurtWho;
  const start = beginParty(s, book, [rio, mio]);
  return put(put(put(start, 'take-job'), 'pass-by'), 'cross', [1, 1]);
};

describe('パーティーの生死判定（#209）', () => {
  it('戦闘の外で倒れたら、すぐ振る。だれか亡くなっても、残りの人で進む', () => {
    const p = fallenAtBridge();
    expect([p.beatId, trialOf(p) !== undefined]).toEqual(['bridge', true]);
    const dead = roll(roll(p, 1, 1), 1, 1);
    expect(dead.beatId).toBe('cut');
    expect(partyHand(book, dead.party).flatMap((c) => c.owners)).not.toContain('リオ');
    // 亡くなった人がいるので、勝っても「だれか死亡」のシーンへ
    const fight = put(dead, 'dash', [6, 6]);
    const act = book.acts[book.jobs.find((j) => j.id === mio.job)?.acts[0] ?? ''];
    if (!act) throw new Error('技がありません');
    expect(playAct(fight, act, undefined, () => [6, 6]).beatId).toBe('arrived-grief');
  });
  it('助かった人は倒れたままで、もう振らない', () => {
    const saved = roll(fallenAtBridge(), 6, 6);
    expect([saved.beatId, leaderOf(saved.party).hp <= 0]).toEqual(['cut', true]);
    const fight = put(saved, 'dash', [6, 6]);
    expect(trialOf(fight)).toBeUndefined();
  });
  it('全員が倒れたら1人ずつ振り、だれか死亡・全滅でシーンが替わる', () => {
    const s = withFoe(escort, 'ambush', { hp: 9, speed: 90, damage: 9 });
    const start = beginParty(s, book, [rio, mio]);
    const down = put(put(put(put(start, 'take-job'), 'pass-by'), 'cross', [6, 6]), 'dash', [6, 6]);
    const one = roll(roll(down, 1, 1), 1, 1);
    expect(trialOf(one)).toEqual({ in: 'trial', route: trialOf(down)?.route });
    expect(roll(one, 6, 6).beatId).toBe('carried-grief');
    const all = roll(roll(one, 1, 1), 1, 1);
    expect(all.beatId).toBe('silence');
    expect(currentBeat(all).end).toBe(true);
  });
});

const rulesOf = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);

describe('命の危険の検査（#209）', () => {
  it('全滅の行き先を書き忘れたり、危険が無いのに書いたりしたら知らせる', () => {
    const forgot = structuredClone(wolves);
    delete forgot.beats['den']?.battle?.wiped;
    expect(rulesOf(forgot)).toContain('deadly-has-wiped');
    const { deadly: _, ...safe } = wolves;
    expect(rulesOf(safe)).toContain('grief-needs-deadly');
  });
  it('長さの目安には、だれか亡くなったときにだけ着くシーンを数えない', () => {
    expect(factsOf(wolves).find((f) => f.label === '長さ')?.value).toBe('短め');
  });
});
