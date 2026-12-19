import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// main の ruleset は、CI の job「check」と「vrt」が通らないとマージさせない（#143、決定 0041）。
// job の名前を変えると、必須の検査がいつまでも来ず、どの PR もマージできなくなる。
// 名前を変えるときは、GitHub の ruleset（パイプラインチェック）も合わせて変える。
it('CI に、ruleset が必須にしている job（check・vrt）がある', () => {
  const ci = readFileSync(join(import.meta.dirname, '..', '.github/workflows/ci.yml'), 'utf8');
  for (const job of ['check', 'vrt']) expect(ci).toMatch(new RegExp(`^  ${job}:$`, 'm'));
});
