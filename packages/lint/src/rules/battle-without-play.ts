import type { Ranged, Rule } from '@oxlint/plugins';
import { onImports } from '../imports.ts';
import { issueUrl } from '../issue.ts';
import { dirOf, fromRoot, normalize } from '../path.ts';

/**
 * 戦闘（game/battle/）は、遊びの状態（Play）を知らない。進めるのは進行（game/progress/）だけ（docs/decisions/0070）。
 * 型だけの読み込みも止める。Play の形に合わせて書くと、戦闘だけを直したり試したりできなくなる。
 */

const CORE = 'packages/core/src/';
const NAME = '@cartagraph/core/';
const BATTLE = `${CORE}game/battle/`;
/** 拡張子を省いても、型の検査は通る */
const PLAY = /^game\/(play(\.[jt]s)?$|progress\/)/;

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        '戦闘（packages/core/src/game/battle/）は、遊びの状態（play.ts）と進行（progress/）を読み込まない',
      url: issueUrl(352),
    },
    messages: {
      play: '戦闘から {{to}} は読み込めません。要る値だけを引数で受け取り、遊びの状態は progress/ で進めてください',
    },
    schema: [],
  },
  create(context) {
    const self = fromRoot(context.filename, context.cwd);
    if (!self.startsWith(BATTLE)) return {};
    const dir = dirOf(self);

    const check = (node: Ranged, source: string) => {
      const target = source.startsWith(NAME)
        ? source.slice(NAME.length)
        : normalize(`${dir}/${source}`).slice(CORE.length);
      if (PLAY.test(target)) context.report({ node, messageId: 'play', data: { to: target } });
    };

    return {
      ...onImports(check),
      TSImportType(node) {
        check(node, node.source.value);
      },
    };
  },
} satisfies Rule;

export default rule;
