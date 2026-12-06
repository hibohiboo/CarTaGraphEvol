import { describe, expect, it } from 'vitest';
import { checkScenario } from '../src/scenario/check.ts';
import type { Scenario } from '../src/scenario/types.ts';

const ok: Scenario = {
  id: 't',
  title: 'テスト',
  start: 'a',
  scenes: {
    a: { text: [''], choices: [{ label: '進む', to: 'b', from: 'seed' }] },
    b: { text: [''], choices: [], end: true },
  },
};

const rulesOf = (s: Scenario) => checkScenario(s).map((p) => p.rule);

describe('シナリオの検査', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(ok)).toEqual([]);
  });
  it('始まりの場面が無い', () => {
    expect(rulesOf({ ...ok, start: 'x' })).toContain('start-exists');
  });
  it('行き先が無い', () => {
    const s = structuredClone(ok);
    s.scenes.a?.choices.push({ label: '迷う', to: 'nowhere', from: 'seed' });
    expect(rulesOf(s)).toContain('choice-target-exists');
  });
  it('たどり着けない場面がある', () => {
    const s = structuredClone(ok);
    s.scenes.c = { text: [''], choices: [], end: true };
    expect(rulesOf(s)).toEqual(['reachable']);
  });
  it('結末でないのに選択肢が無い／結末なのに選択肢がある', () => {
    const s = structuredClone(ok);
    s.scenes.b = { text: [''], choices: [{ label: '戻る', to: 'a', from: 'seed' }], end: true };
    s.scenes.a = { text: [''], choices: [{ label: '進む', to: 'b', from: 'seed' }] };
    expect(rulesOf(s)).toContain('no-dead-end');
  });
  it('出どころが Issue 番号になっていない', () => {
    const s = structuredClone(ok);
    s.scenes.a?.choices.splice(0, 1, { label: '進む', to: 'b', from: 0 });
    expect(rulesOf(s)).toEqual(['choice-has-origin']);
  });
});
