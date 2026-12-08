import { readdirSync, readFileSync } from 'node:fs';
import { formatScenarioJson } from '@cartagraph/core/scenario/edit.ts';

// アプリから文を直して PR にする（#29）。アプリが書き出す形と、ファイルの形をそろえておく
describe('シナリオのファイルの形', () => {
  const files = readdirSync('scenarios').filter((f) => f.endsWith('.json'));

  it.each(files)('%s はアプリが書き出す形で、ファイル名が id と同じ', (file) => {
    const text = readFileSync(`scenarios/${file}`, 'utf8');
    const data: unknown = JSON.parse(text);
    expect(text).toBe(formatScenarioJson(data));
    expect(data).toMatchObject({ id: file.replace(/\.json$/, '') });
  });
});
