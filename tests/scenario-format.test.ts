import { readdirSync, readFileSync } from 'node:fs';
import { formatScenarioJson } from '@cartagraph/core/scenario/edit.ts';
import { keepOrder } from '@cartagraph/core/scenario/write.ts';
import { parseWorld } from '@cartagraph/schema/game/world.ts';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';

// アプリから文を直して PR にする（#29）。アプリが書き出す形と、ファイルの形をそろえておく
describe('シナリオのファイルの形', () => {
  const files = readdirSync('scenarios').filter((f) => f.endsWith('.json'));

  it.each(files)('%s はアプリが書き出す形で、ファイル名が id と同じ', (file) => {
    const text = readFileSync(`scenarios/${file}`, 'utf8');
    const data: unknown = JSON.parse(text);
    expect(text).toBe(formatScenarioJson(data));
    expect(data).toMatchObject({ id: file.replace(/\.json$/, '') });
  });

  // 「シナリオ編集」（#168）は、読み込んだシナリオを、ファイルのキーの並びにそろえて書き出す。直していないところは差分にならない
  it.each(files)('%s は、読み込んで並びをそろえると、元のファイルと同じ文字になる', (file) => {
    const text = readFileSync(`scenarios/${file}`, 'utf8');
    const data: unknown = JSON.parse(text);
    expect(formatScenarioJson(keepOrder(data, parseScenario(data, file)))).toBe(text);
  });

  // 「世界観」（#225）も、直していないところは差分にならない
  it('data/world.json は、読み込んで並びをそろえると、元のファイルと同じ文字になる', () => {
    const text = readFileSync('data/world.json', 'utf8');
    const data: unknown = JSON.parse(text);
    expect(formatScenarioJson(keepOrder(data, parseWorld(data)))).toBe(text);
  });
});
