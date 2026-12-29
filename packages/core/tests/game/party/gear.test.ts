import { noticesOf } from '../../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { leaderOf, maxVitalsOf } from '../../../src/game/party/members.ts';
import { isEquipped, startingGear, toggle, type Equip } from '../../../src/game/party/gear.ts';
import { battleOf } from '../../../src/game/play.ts';
import { beginPlay } from '../../../src/game/progress/start.ts';
import { playAct } from '../../../src/game/progress/act.ts';
import { playEquip } from '../../../src/game/progress/equip.ts';
import { replay, reportState } from '../../../src/report/report.ts';
import { trailOf } from '../../../src/game/footprint/trail.ts';
import { book, cave, put } from '../../cave.ts';

const g = (id: string, tag: string, more: Partial<Equip> = {}): Equip => ({
  id,
  name: id,
  text: '',
  tags: [tag],
  ...more,
});
const ids = (gear: Equip[]) => gear.filter(isEquipped).map((x) => x.id);
const on = (gear: Equip[], id: string) => toggle(gear, id, true) ?? gear;
const warrior = { name: 'リオ', origin: 'mountain', job: 'warrior' };

describe('装備（#111）', () => {
  it('片手は2つまで付けられ、3つ目は付けられない', () => {
    const gear = on(on([g('a', '片手'), g('b', '片手'), g('c', '片手')], 'a'), 'b');
    expect(ids(gear)).toEqual(['a', 'b']);
    expect(toggle(gear, 'c', true)).toBeUndefined();
  });
  it('片手を1つ付けていると、両手は付けられない（外せば付けられる）', () => {
    const gear = on([g('a', '片手'), g('t', '両手')], 'a');
    expect(toggle(gear, 't', true)).toBeUndefined();
    expect(ids(on(toggle(gear, 'a', false) ?? [], 't'))).toEqual(['t']);
  });
  it('両手を付けていると、片手は付けられない。頭・体は手とは別に1つずつ', () => {
    const gear = on([g('t', '両手'), g('a', '片手'), g('h', '頭'), g('h2', '頭')], 't');
    expect(toggle(gear, 'a', true)).toBeUndefined();
    const helm = on(gear, 'h');
    expect(ids(helm)).toEqual(['t', 'h']);
    expect(toggle(helm, 'h2', true)).toBeUndefined();
  });
  it('職業の初めの装備は、部位が空いていれば付け、空いていなければ袋に入れる', () => {
    const gear = startingGear(book, warrior);
    expect(gear.map((x) => [x.id, isEquipped(x)])).toEqual([
      ['axe', true],
      ['buckler', false],
      ['iron-helm', true],
    ]);
  });
  it('装備の値は HP の最大に足す。戦闘の外ではいつでも付け外しでき、外すと HP は新しい最大まで', () => {
    const play = beginPlay(cave, book, warrior);
    expect(maxVitalsOf(leaderOf(play.party)).hp).toBe(7);
    expect(leaderOf(play.party).hp).toBe(7);
    const off = playEquip(play, 'iron-helm', false);
    expect(leaderOf(off.party).hp).toBe(6);
    expect(noticesOf(off)).toEqual(['「鉄の兜」を袋にしまった']);
    expect(playEquip(play, 'buckler', true)).toBe(play);
    // 出したカードと見分けられるように残す（#213）
    expect(trailOf(off, book)[0]?.cards).toMatchObject([
      { card: { id: 'iron-helm' }, equip: 'off' },
    ]);
  });
  it('戦闘の中では、冒険者の手番にカウントを払って付け替える。足跡からも作り直せる', () => {
    let play = beginPlay(cave, book, warrior);
    for (const id of ['team-up', 'answer', 'go-cave', 'sneak', 'climb', 'charge']) {
      play = put(play, id, [6, 6]);
    }
    play = playEquip(play, 'axe', false);
    play = playEquip(play, 'buckler', true);
    const pc = battleOf(play)?.fighters.find((f) => f.key === 'pc');
    expect(pc?.armor).toBe(1);
    expect(pc?.power).toBe(0);
    const bash = book.acts.bash;
    if (!bash) throw new Error('bash');
    play = playAct(play, bash, undefined, () => [6, 6]);
    const again = replay(cave, book, reportState(play));
    expect(battleOf(again)).toEqual(battleOf(play));
    expect(leaderOf(again.party).gear).toEqual(leaderOf(play.party).gear);
    const fight = trailOf(play, book).find((s) => s.battle);
    expect(fight?.battle?.rounds.flatMap((r) => r.lines)).toContain('「木の盾」を装備した');
  });
});
