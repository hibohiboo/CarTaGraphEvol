import { parse } from '@babel/parser';
import type { CallExpression, Node } from '@babel/types';
import { isAdversarial, summaryNote, type Summary } from './adversarial.ts';

/**
 * PR で足した・変えた・消したテストの名前を並べる（#113）。スマホで PR のファイルを開かずに、何を確かめたかが分かるように。
 * テストを走らせず、ソースから describe・it・test の名前を読む。名前は「describe ＞ it」の形。
 */

/** テストの名前と、その中身（中身が違えば「変えた」） */
export type Titles = Map<string, string>;

const CALLS = new Set(['describe', 'it', 'test']);

/** 呼んでいる関数の名前（describe・it・test、test.describe なども） */
function calleeOf(node: CallExpression): string | undefined {
  const e = node.callee;
  if (e.type === 'Identifier') return e.name;
  if (
    e.type === 'MemberExpression' &&
    e.object.type === 'Identifier' &&
    e.property.type === 'Identifier'
  ) {
    return e.property.name;
  }
  return undefined;
}

/** 名前の引数。文字列ならそのまま、`${}` の入った文字列はソースのまま */
function titleOf(arg: Node | undefined, source: string): string | undefined {
  if (arg?.type === 'StringLiteral') return arg.value;
  if (arg?.type === 'TemplateLiteral')
    return source.slice((arg.start ?? 0) + 1, (arg.end ?? 0) - 1);
  return undefined;
}

/** ノードの子（AST を下へたどる） */
function childrenOf(node: Node): Node[] {
  return Object.entries(node).flatMap(([key, v]: [string, unknown]) => {
    if (key === 'loc' || key.endsWith('Comments')) return [];
    const list: unknown[] = Array.isArray(v) ? v : [v];
    return list.filter(
      (x): x is Node =>
        typeof x === 'object' && x !== null && 'type' in x && typeof x.type === 'string',
    );
  });
}

/** describe・it・test の呼び出しなら、その名前と中身。group は describe（名前の前に付くだけ） */
function testOf(
  call: CallExpression,
  source: string,
): { title: string; body: string; group: boolean } | undefined {
  const name = calleeOf(call);
  const title = name && CALLS.has(name) ? titleOf(call.arguments[0], source) : undefined;
  if (title === undefined) return undefined;
  const body = call.arguments[1];
  const text = body ? source.slice(body.start ?? 0, body.end ?? 0) : '';
  return { title, body: text, group: name === 'describe' };
}

/** テストのファイルのソースから、テストの名前と中身を読む */
export function titlesOf(source: string): Titles {
  const out: Titles = new Map();
  if (!source) return out;
  const ast = parse(source, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  const visit = (node: Node, path: string[]): void => {
    const found = node.type === 'CallExpression' ? testOf(node, source) : undefined;
    const here = found ? [...path, found.title] : path;
    if (found && !found.group) out.set(here.join(' ＞ '), found.body);
    for (const c of childrenOf(node)) visit(c, here);
  };
  visit(ast.program, []);
  return out;
}

/** 1つのファイルの増減 */
export interface FileChange {
  file: string;
  added: string[];
  changed: string[];
  removed: string[];
}

/** main のときと、いまのテストの名前を比べる */
export function compare(file: string, before: Titles, after: Titles): FileChange {
  const keys = (m: Titles) => [...m.keys()];
  return {
    file,
    added: keys(after).filter((k) => !before.has(k)),
    changed: keys(after).filter((k) => before.has(k) && before.get(k) !== after.get(k)),
    removed: keys(before).filter((k) => !after.has(k)),
  };
}

/** コメントのしるし。前のコメントを探して書き換えるのに使う */
export const MARK = '<!-- cartagraph-tests -->';

const section = (label: string, changes: FileChange[], pick: (c: FileChange) => string[]) => {
  const files = changes.filter((c) => pick(c).length > 0);
  const count = files.reduce((n, c) => n + pick(c).length, 0);
  if (count === 0) return [];
  return [
    `**${label}（${String(count)}）**`,
    ...files.flatMap((c) => [`- \`${c.file}\``, ...pick(c).map((t) => `  - ${t}`)]),
    '',
  ];
};

/**
 * 足した・変えた・消したを、通常のテストと敵対的テスト（#155）に分けて書く。
 * 通常は通らないとマージできず、敵対的は落ちてもマージできる
 */
function sections(changes: FileChange[]): string[] {
  const normal = changes.filter((c) => !isAdversarial(c.file));
  const adversarial = changes.filter((c) => isAdversarial(c.file));
  const kinds = [
    ['足した', (c: FileChange) => c.added],
    ['変えた', (c: FileChange) => c.changed],
    ['消した', (c: FileChange) => c.removed],
  ] as const;
  return kinds.flatMap(([label, pick]) => [
    ...section(`${label}・通常`, normal, pick),
    ...section(`${label}・敵対的`, adversarial, pick),
  ]);
}

/** PR のコメントの本文。summary は敵対的テストのいまの結果（#155） */
export function noteOf(changes: FileChange[], sha: string, summary?: Summary): string {
  const body = sections(changes);
  return [
    MARK,
    `**テストの増減**（${sha.slice(0, 7)} の版。main と比べて。通常は通らないとマージできず、敵対的は落ちてもマージできる）`,
    '',
    ...(body.length > 0 ? body : ['テストの増減はありません。', '']),
    ...summaryNote(summary),
  ]
    .join('\n')
    .trimEnd();
}
