import { rules as eslintRules } from '../../eslint-rules/index.ts';
import { REPO } from '../config.ts';
import { scenarioRules } from '../scenario/check.ts';
import { h } from './h.ts';

const issueLink = (n: number) =>
  h(
    'a',
    {
      href: `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`,
      target: '_blank',
      rel: 'noopener',
    },
    `#${String(n)}`,
  );

/** 守っているルールの一覧。中身はルールのファイルが正で、ここは写さずに読むだけ */
export function rulesView(): HTMLElement {
  return h(
    'section',
    {},
    h('h1', {}, 'ルール'),
    h('h2', {}, 'シナリオ'),
    h(
      'ul',
      { class: 'list' },
      ...scenarioRules.map((r) => h('li', {}, r.description, ' ', issueLink(r.origin))),
    ),
    h('h2', {}, 'コード（ESLint）'),
    h(
      'ul',
      { class: 'list' },
      ...Object.entries(eslintRules).map(([id, r]) =>
        h(
          'li',
          {},
          r.meta?.docs?.description ?? id,
          ' ',
          h('a', { href: r.meta?.docs?.url ?? '#', target: '_blank', rel: 'noopener' }, 'きっかけ'),
        ),
      ),
    ),
  );
}
