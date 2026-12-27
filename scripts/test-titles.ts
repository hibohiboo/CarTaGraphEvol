import { parse } from '@babel/parser';
import type { CallExpression, Node } from '@babel/types';
import { isAdversarial, summaryNote, type Summary } from './adversarial.ts';

/** スマホで PR のファイルを開かずに、何を確かめたかが分かるようにする（#113）。テストは走らせず、ソースから名前を読む */

/** 名前 → 中身。中身が違えば「変えた」とみる */
export type Titles = Map<string, string>;

const CALLS = new Set(['describe', 'it', 'test']);

/** test.describe（VRT）は describe、it.skip・it.each(…)(…) などは it とみる（#159） */
function calleeOf(node: CallExpression): string | undefined {
  const e = node.callee.type === 'CallExpression' ? node.callee.callee : node.callee;
  if (e.type === 'Identifier') return node.callee === e ? e.name : undefined;
  if (e.type !== 'MemberExpression' || e.object.type !== 'Identifier') return undefined;
  if (e.property.type === 'Identifier' && CALLS.has(e.property.name)) return e.property.name;
  return e.object.name;
}

/** new RuleTester().run(名前, ルール, { valid, invalid }) の形 */
function ruleTesterOf(call: CallExpression, source: string): string | undefined {
  const e = call.callee;
  const run =
    e.type === 'MemberExpression' &&
    e.property.type === 'Identifier' &&
    e.property.name === 'run' &&
    e.object.type === 'NewExpression' &&
    e.object.callee.type === 'Identifier' &&
    e.object.callee.name === 'RuleTester';
  return run ? titleOf(call.arguments[0], source) : undefined;
}

/** 例：normal('コード')・at('x.ts', 'コード') */
function lastString(node: Node | undefined, source: string): string | undefined {
  if (node?.type !== 'CallExpression') return undefined;
  const texts = node.arguments.flatMap((a) => {
    const t = titleOf(a, source);
    return t === undefined ? [] : [t];
  });
  return texts.at(-1);
}

/** code の文字列か、{ ...normal('コード') } の形 */
function codeOf(el: Node, source: string): string | undefined {
  if (el.type !== 'ObjectExpression') return titleOf(el, source) ?? lastString(el, source);
  for (const p of el.properties) {
    if (p.type === 'ObjectProperty' && p.key.type === 'Identifier' && p.key.name === 'code') {
      return titleOf(p.value, source);
    }
    if (p.type === 'SpreadElement') return lastString(p.argument, source);
  }
  return undefined;
}

const caseTitleOf = (el: Node, source: string): string =>
  codeOf(el, source) ??
  source
    .slice(el.start ?? 0, el.end ?? 0)
    .replace(/\s+/g, ' ')
    .trim();

/** vitest は RuleTester の中で describe・it を作るので、ソースに it が無い（#159） */
function ruleCases(call: CallExpression, name: string, source: string): [string[], string][] {
  const cases = call.arguments[2];
  if (cases?.type !== 'ObjectExpression') return [];
  return cases.properties.flatMap((p) => {
    if (p.type !== 'ObjectProperty' || p.key.type !== 'Identifier') return [];
    if (p.value.type !== 'ArrayExpression') return [];
    const kind = p.key.name;
    return p.value.elements.flatMap((el): [string[], string][] =>
      el ? [[[name, kind, caseTitleOf(el, source)], source.slice(el.start ?? 0, el.end ?? 0)]] : [],
    );
  });
}

/** `${}` の入った文字列は、ソースのまま返す */
function titleOf(arg: Node | undefined, source: string): string | undefined {
  if (arg?.type === 'StringLiteral') return arg.value;
  if (arg?.type === 'TemplateLiteral')
    return source.slice((arg.start ?? 0) + 1, (arg.end ?? 0) - 1);
  return undefined;
}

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

export function titlesOf(source: string): Titles {
  const out: Titles = new Map();
  if (!source) return out;
  const ast = parse(source, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
  const visit = (node: Node, path: string[]): void => {
    const tester = node.type === 'CallExpression' ? ruleTesterOf(node, source) : undefined;
    if (node.type === 'CallExpression' && tester !== undefined) {
      for (const [names, body] of ruleCases(node, tester, source)) {
        out.set([...path, ...names].join(' ＞ '), body);
      }
    }
    const found = node.type === 'CallExpression' ? testOf(node, source) : undefined;
    const here = found ? [...path, found.title] : path;
    if (found && !found.group) out.set(here.join(' ＞ '), found.body);
    for (const c of childrenOf(node)) visit(c, here);
  };
  visit(ast.program, []);
  return out;
}

export interface FileChange {
  file: string;
  added: string[];
  changed: string[];
  removed: string[];
}

export function compare(file: string, before: Titles, after: Titles): FileChange {
  const keys = (m: Titles) => [...m.keys()];
  return {
    file,
    added: keys(after).filter((k) => !before.has(k)),
    changed: keys(after).filter((k) => before.has(k) && before.get(k) !== after.get(k)),
    removed: keys(before).filter((k) => !after.has(k)),
  };
}

/** 前のコメントを探して書き換えるためのしるし */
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

/** 通常は通らないとマージできず、敵対的は落ちてもマージできるので、分けて書く */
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

export function noteOf(changes: FileChange[], sha: string, summary?: Summary): string {
  const body = sections(changes);
  return [
    MARK,
    `**テストの増減**（コミット ${sha.slice(0, 7)}。main と比べて。通常は通らないとマージできず、敵対的は落ちてもマージできる）`,
    '',
    ...(body.length > 0 ? body : ['テストの増減はありません。', '']),
    ...summaryNote(summary),
  ]
    .join('\n')
    .trimEnd();
}
