import { readdirSync, readFileSync } from 'node:fs';

// 部品を足したら見本帳にも足す（#10）。src/components/ の部品は、すべて見本帳に並べる
describe('見本帳', () => {
  const catalog = readFileSync('src/app/catalog/Catalog.tsx', 'utf8');
  const parts = readdirSync('src/components').filter((f) => f.endsWith('.tsx'));

  it.each(parts)('%s が並んでいる', (file) => {
    expect(catalog).toContain(`components/${file}`);
  });
});
