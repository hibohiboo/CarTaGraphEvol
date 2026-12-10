import { describe, expect, it } from 'vitest';
import { canEquip, isEquipped, startingGear, toggle, type Equip } from '../../src/game/gear.ts';
import { beginPlay, maxOf, playAct, playEquip } from '../../src/game/play.ts';
import { replay, reportState } from '../../src/report/report.ts';
import { trailOf } from '../../src/game/trail.ts';
import { book, cave, put } from '../cave.ts';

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
  it('片手は2つまで。両手を付けると片手は付けられない。頭・体は1つずつ', () => {
    let gear = [g('a', '片手'), g('b', '片手'), g('c', '片手'), g('t', '両手'), g('h', '頭')];
    gear = on(on(gear, 'a'), 'b');
    expect(ids(gear)).toEqual(['a', 'b']);
    expect(toggle(gear, 'c', true)).toBeUndefined();
    expect(toggle(gear, 't', true)).toBeUndefined();
    gear = on(toggle(toggle(gear, 'a', false) ?? [], 'b', false) ?? [], 't');
    expect(ids(gear)).toEqual(['t']);
    expect(canEquip(gear, g('x', '片手'))).toBe(false);
    expect(ids(on(gear, 'h'))).toEqual(['t', 'h']);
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
    expect(maxOf(play).hp).toBe(7);
    expect(play.hp).toBe(7);
    const off = playEquip(play, 'iron-helm', false);
    expect(off.hp).toBe(6);
    expect(off.lines).toEqual(['「鉄の兜」を袋にしまった']);
    expect(playEquip(play, 'buckler', true)).toBe(play);
  });
  it('戦闘の中では、冒険者の手番にカウントを払って付け替える。足跡からも作り直せる', () => {
    let play = beginPlay(cave, book, warrior);
    for (const id of ['team-up', 'answer', 'go-cave', 'sneak', 'climb', 'charge']) {
      play = put(play, id, [6, 6]);
    }
    play = playEquip(play, 'axe', false);
    play = playEquip(play, 'buckler', true);
    const pc = play.battle?.fighters.find((f) => f.key === 'pc');
    expect(pc?.guard).toBe(1);
    expect(pc?.power).toBe(0);
    const bash = book.acts.bash;
    if (!bash) throw new Error('bash');
    play = playAct(play, bash, undefined, () => [6, 6]);
    const again = replay(cave, book, reportState(play));
    expect(again.battle).toEqual(play.battle);
    expect(again.gear).toEqual(play.gear);
    const fight = trailOf(play, book).find((s) => s.battle);
    expect(fight?.battle?.rounds.flatMap((r) => r.lines)).toContain('「木の盾」を装備した');
  });
});
