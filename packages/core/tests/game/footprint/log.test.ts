import { lastOf, noticesOf } from '../../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import wolvesJson from '../../../../../scenarios/wolves.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { logOf } from '../../../src/game/footprint/log.ts';
import { messagesOf } from '../../../src/game/footprint/messages.ts';
import { trialOf, currentBeat, type Play } from '../../../src/game/play.ts';
import { beginPlay } from '../../../src/game/progress/start.ts';
import { playAct } from '../../../src/game/progress/act.ts';
import { book, cave, character, put } from '../../cave.ts';

const WAY = ['look-mina', 'team-up', 'answer', 'go-cave', 'sneak', 'climb', 'charge'];
const textsOf = (play: Play) => logOf(play).flatMap((s) => s.lines.map((l) => l.text));

describe('過去ログ（#330）', () => {
  it('通ったシーンの描写・出したカード・結果の文が、抜けずに順に並ぶ', () => {
    let play = beginPlay(cave, book, character);
    const shown = [...currentBeat(play).text];
    for (const id of WAY) {
      const before = play.beatId;
      play = put(play, id, [6, 6]);
      shown.push(...(lastOf(play)?.outcome.text ?? []));
      if (play.beatId !== before) shown.push(...currentBeat(play).text);
    }
    const texts = textsOf(play);
    let at = -1;
    for (const line of shown) {
      at = texts.indexOf(line, at + 1);
      expect(at, line).toBeGreaterThanOrEqual(0);
    }
    const puts = logOf(play).flatMap((s) => s.lines.filter((l) => l.kind === 'put'));
    expect(puts).toHaveLength(WAY.length);
  });
  it('戦闘のシーンは、描写のあとに、始まりからの知らせが並ぶ', () => {
    let play = beginPlay(cave, book, character);
    for (const id of WAY) play = put(play, id, [6, 6]);
    const bash = book.acts.bash;
    if (!bash) throw new Error('bash');
    const opening = noticesOf(play);
    play = playAct(play, bash, undefined, () => [6, 6]);
    const battle = logOf(play).find((s) => s.title === '広間の戦い');
    const story = cave.beats.fight?.text ?? [];
    const [declared = '', ...results] = messagesOf(play).map((m) => m.text);
    // 判定の式は、窓では読ませず、ここにだけ残す（#462）
    const roll = battle?.lines.find((l) => l.text.includes('2d6'))?.text ?? '';
    expect(roll).toContain('……命中');
    expect([declared, ...results].filter((t) => t.includes('2d6'))).toEqual([]);
    expect(battle?.lines.map((l) => l.text)).toEqual([
      ...story,
      ...opening,
      declared,
      roll,
      ...results,
    ]);
  });
  it('同じシーンにとどまっても、状況は1度だけ載る', () => {
    let play = beginPlay(cave, book, character);
    play = put(play, 'look-mina', [6, 6]);
    const situation = currentBeat(play).situation?.[0];
    if (!situation) throw new Error('situation');
    expect(textsOf(play).filter((t) => t === situation)).toHaveLength(1);
  });
  it('持ち物は文で渡すので、配られたカードを仕組みの言葉では載せない（#385）', () => {
    let play = beginPlay(cave, book, character);
    for (const id of ['look-mina', 'team-up']) play = put(play, id, [6, 6]);
    expect(textsOf(play).join()).not.toContain('持っているカード');
  });
  it('生死判定のあいだに、画面に出ていない状況を載せない', () => {
    const wolves = parseScenario(wolvesJson);
    const den = wolves.beats.den;
    if (!den?.battle || !den.situation?.[0]) throw new Error('den');
    const moves = [{ name: '一撃', count: 1, damage: 9 }];
    den.battle.foes = [{ id: 'x', name: '敵', hp: 9, speed: 30, evade: 2, moves }];
    let play = beginPlay(wolves, book, character);
    while (play.beatId !== 'den') {
      const card = currentBeat(play).sceneCards.find((c) => c.outcome.to)?.card;
      if (!card) throw new Error('card');
      play = put(play, card.id, [6, 6]);
    }
    expect(trialOf(play)).toBeDefined();
    expect(textsOf(play)).not.toContain(den.situation[0]);
  });
});
