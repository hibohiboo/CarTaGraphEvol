import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const src = join(import.meta.dirname, '..', 'src');

// 部品を足したら見本帳にも足す（#10）。src/components/ の部品（大文字で始まるファイル）は、すべて見本帳に並べる。
// 部品は components/ の下のディレクトリにも分けて置く（#89）
describe('見本帳', () => {
  const catalog = readFileSync(join(src, 'app/catalog/Catalog.tsx'), 'utf8');
  const parts = readdirSync(join(src, 'components'), { recursive: true, encoding: 'utf8' })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => /^[A-Z].*\.tsx$/.test(basename(f)));

  it('components/ の部品が、すべて並んでいる', () => {
    expect(parts.filter((file) => !catalog.includes(`components/${file}`))).toEqual([]);
  });
});
