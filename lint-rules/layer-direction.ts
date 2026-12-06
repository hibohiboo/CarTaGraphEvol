import type { Ranged, Rule } from '@oxlint/plugins';
import { issueUrl } from './issue.ts';

/**
 * src/ の置き場所と、読み込みの向きを守る。
 * きっかけ：#15。1ファイルに部品が溜まり、どこに何を置くかの筋が無かった。
 * Bulletproof React を下敷きにして、下の層だけを読み込めるようにした（docs/decisions/0006）。
 *
 *   config → domain → lib → components → features → app → main.tsx
 *
 * - 上の層を読み込まない（例：lib から components は読めない）
 * - features どうしは読み合わない（組み合わせるのは app）
 * - domain は外のパッケージを読み込まない（React にも触れず、CLI やテストからそのまま使える）
 * - src/ の中は、上の置き場所のどれかに置く
 *
 * アプリの「ルール」にも同梱されるので、node:path は使わない。
 */

const LAYERS = ['config', 'domain', 'lib', 'components', 'features', 'app', 'main'] as const;
type Layer = (typeof LAYERS)[number];

interface Place {
  layer: Layer;
  /** features の中の機能名 */
  slice?: string;
}

/** src/ からの相対パス（例 'features/play/Play.tsx'）の置き場所。置き場所の外なら undefined */
function placeOf(rel: string): Place | undefined {
  if (rel === 'config.ts') return { layer: 'config' };
  if (rel === 'main.tsx') return { layer: 'main' };
  const [top, second, ...rest] = rel.split('/');
  if (top === 'features') {
    return second !== undefined && rest.length > 0
      ? { layer: 'features', slice: second }
      : undefined;
  }
  const layer = LAYERS.find((l) => l === top);
  return layer !== undefined && second !== undefined ? { layer } : undefined;
}

/** '/' 区切りのパスの '.' と '..' を畳む */
function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (seg === '..') out.pop();
    else if (seg !== '.' && seg !== '') out.push(seg);
  }
  return out.join('/');
}

/** リポジトリの根からの相対パス */
function fromRoot(filename: string, cwd: string): string {
  const f = filename.replaceAll('\\', '/');
  const c = cwd.replaceAll('\\', '/').replace(/\/$/, '');
  return normalize(f.startsWith(`${c}/`) ? f.slice(c.length + 1) : f);
}

const rank = (l: Layer): number => LAYERS.indexOf(l);

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'src/ は config → domain → lib → components → features → app の順に置き、下の層だけを読み込む',
      url: issueUrl(15),
    },
    messages: {
      placement:
        'src/ の中は config.ts・main.tsx・domain/・lib/・components/・features/<機能>/・app/ のどれかに置いてください',
      upward: '{{from}} から上の層の {{to}} は読み込めません（読み込めるのは下の層だけ）',
      crossFeature:
        '機能 {{from}} から、別の機能 {{to}} は読み込めません。組み合わせるのは app/ で',
      domainPackage:
        'domain は外のパッケージ（{{name}}）を読み込みません。React や通信は lib・components・features へ',
    },
    schema: [],
  },
  create(context) {
    const self = fromRoot(context.filename, context.cwd);
    if (!self.startsWith('src/')) return {};
    const rel = self.slice('src/'.length);
    const here = placeOf(rel);
    const dir = self.split('/').slice(0, -1).join('/');

    const check = (node: Ranged, source: string) => {
      if (!here) return;
      if (!source.startsWith('.')) {
        if (here.layer === 'domain') {
          context.report({ node, messageId: 'domainPackage', data: { name: source } });
        }
        return;
      }
      const target = normalize(`${dir}/${source}`);
      if (!target.startsWith('src/')) return; // data/・lint-rules/ など src/ の外は見ない
      const there = placeOf(target.slice('src/'.length));
      if (!there) return; // 行き先の置き場所違いは、行き先のファイルで知らせる
      if (rank(there.layer) > rank(here.layer)) {
        context.report({ node, messageId: 'upward', data: { from: here.layer, to: there.layer } });
      } else if (
        there.layer === 'features' &&
        here.layer === 'features' &&
        there.slice !== here.slice
      ) {
        context.report({
          node,
          messageId: 'crossFeature',
          data: { from: String(here.slice), to: String(there.slice) },
        });
      }
    };

    return {
      Program(node) {
        if (!here) context.report({ node, messageId: 'placement' });
      },
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
          check(node, node.source.value);
        }
      },
    };
  },
} satisfies Rule;

export default rule;
