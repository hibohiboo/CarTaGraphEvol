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
  it('tests/ の下のディレクトリは、src/ にも同じものがある', () => {
    const missing = packages.flatMap((pkg) =>
      dirsUnder(`${pkg}/tests`)
        .map((d) => relative(join(root, pkg, 'tests'), join(root, d)))
        .filter((rel) => rel !== '' && !existsSync(join(root, pkg, 'src', rel)))
        .map((rel) => `${pkg}/tests/${rel}`),
    );
    expect(missing).toEqual([]);
  });

  it(`1つのディレクトリに置くテストは ${String(MAX_TESTS_PER_DIR)} 本まで`, () => {
    const over = testDirs.filter(
      (dir) =>
        readdirSync(join(root, dir)).filter((f) => f.endsWith('.test.ts')).length >
        MAX_TESTS_PER_DIR,
    );
    expect(over).toEqual([]);
  });
});

// コードのディレクトリに置くファイルは、CSS なども含めて 10 まで。超えたら下にディレクトリを切って分ける
// （#89、docs/decisions/0030）
describe('コードの置き場所', () => {
  it(`1つのディレクトリに置くファイルは ${String(MAX_FILES_PER_DIR)} まで`, () => {
    const over = codeDirs.filter(
      (dir) =>
        readdirSync(join(root, dir), { withFileTypes: true }).filter((d) => d.isFile()).length >
        MAX_FILES_PER_DIR,
    );
    expect(over).toEqual([]);
  });
});
