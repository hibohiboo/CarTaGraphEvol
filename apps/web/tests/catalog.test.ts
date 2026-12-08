import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = join(import.meta.dirname, '..', 'src');

// 部品を足したら見本帳にも足す（#10）。src/components/ の部品（大文字で始まるファイル）は、すべて見本帳に並べる
describe('見本帳', () => {
  const catalog = readFileSync(join(src, 'app/catalog/Catalog.tsx'), 'utf8');
  const parts = readdirSync(join(src, 'components')).filter((f) => /^[A-Z].*\.tsx$/.test(f));

  it.each(parts)('%s が並んでいる', (file) => {
    expect(catalog).toContain(`components/${file}`);
  });
});
