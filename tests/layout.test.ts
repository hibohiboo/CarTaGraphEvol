import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

// テストとコードの置き場所。1つのディレクトリに溜めすぎず、どこに何があるかをパスで分かるようにする
const root = join(import.meta.dirname, '..');
const MAX_TESTS_PER_DIR = 10;
const MAX_FILES_PER_DIR = 10;

/** apps/・packages/ の下で、sub を持つ package */
const packagesWith = (sub: string): string[] =>
  ['apps', 'packages'].flatMap((group) =>
    readdirSync(join(root, group), { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(root, group, d.name, sub)))
      .map((d) => `${group}/${d.name}`),
  );

/** dir の下のディレクトリ（dir 自身も含む）を、root からの相対パスで返す */
function dirsUnder(dir: string): string[] {
  const subs = readdirSync(join(root, dir), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => dirsUnder(`${dir}/${d.name}`));
  return [dir, ...subs];
}

const packages = packagesWith('tests');
const testDirs = ['tests', ...packages.flatMap((p) => dirsUnder(`${p}/tests`))];
const codeDirs = ['scripts', ...packagesWith('src').flatMap((p) => dirsUnder(`${p}/src`))];

// テストは package の tests/ に、src/ と同じ形で置く（#78、docs/decisions/0023）。
// 1つの置き場所のコードを見るテストは src/ と同じパスへ、いくつもの置き場所にまたがるテストは tests/ の直下へ
describe('テストの置き場所', () => {
  it.each(packages)('%s の tests/ の下のディレクトリは、src/ にも同じものがある', (pkg) => {
    const missing = dirsUnder(`${pkg}/tests`)
      .map((d) => relative(join(root, pkg, 'tests'), join(root, d)))
      .filter((rel) => rel !== '' && !existsSync(join(root, pkg, 'src', rel)));
    expect(missing).toEqual([]);
  });

  it.each(testDirs)(`%s に置くテストは ${MAX_TESTS_PER_DIR} 本まで`, (dir) => {
    const tests = readdirSync(join(root, dir)).filter((f) => f.endsWith('.test.ts'));
    expect(tests.length).toBeLessThanOrEqual(MAX_TESTS_PER_DIR);
  });
});

// コードのディレクトリに置くファイルは、CSS なども含めて 10 まで。超えたら下にディレクトリを切って分ける
// （#89、docs/decisions/0030）
describe('コードの置き場所', () => {
  it.each(codeDirs)(`%s に置くファイルは ${MAX_FILES_PER_DIR} まで`, (dir) => {
    const files = readdirSync(join(root, dir), { withFileTypes: true }).filter((d) => d.isFile());
    expect(files.length).toBeLessThanOrEqual(MAX_FILES_PER_DIR);
  });
});
