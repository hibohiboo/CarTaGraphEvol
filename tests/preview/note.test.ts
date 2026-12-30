import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import { expect, it } from 'vitest';
import { previewNote } from '../../scripts/preview/note.ts';
import { readJson } from '../../scripts/repo-files.ts';

const [rain, barn, cave] = ['rain', 'barn', 'cave'].map((id) =>
  parseScenario(readJson(`scenarios/${id}.json`)),
);

it('プレビューのコメントに、1つの話だけを遊ぶリンクを、話の順に並べる（#368）', () => {
  if (!rain || !barn || !cave) throw new Error('シナリオが読めない');
  const note = previewNote([rain, barn, cave], 'https://id-1.example.dev', '0123456789');
  // CI は、この印で始まるコメントを書き換える
  expect(note.startsWith('<!-- cartagraph-preview -->')).toBe(true);
  expect(note.match(/\(https.*\)/g)).toEqual([
    '(https://id-1.example.dev/#/try/barn)',
    '(https://id-1.example.dev/#/try/rain)',
  ]);
  expect(note).toContain('コミット 0123456 の');
});
