import { describe, expect, it } from 'vitest';
import { parseScenario } from '../src/scenario/parse.ts';

const raw = {
  id: 't',
  title: 'テスト',
  start: 'a',
  scenes: {
    a: { text: ['はじめ'], choices: [{ label: '進む', to: 'b', from: 'seed' }] },
    b: { text: ['おわり'], choices: [], end: true },
  },
};

describe('シナリオの読み込み', () => {
  it('形が合っていれば、そのまま読める', () => {
    expect(parseScenario(raw)).toEqual(raw);
  });
  it('形が違えば、どこが違うかを添えて止まる', () => {
    const bad = structuredClone(raw) as { scenes: { a: { choices: { from: unknown }[] } } };
    const c = bad.scenes.a.choices[0];
    if (c) c.from = undefined;
    expect(() => parseScenario(bad)).toThrow("シナリオ.scenes.a.choices[0].from は 'seed' か");
  });
});
