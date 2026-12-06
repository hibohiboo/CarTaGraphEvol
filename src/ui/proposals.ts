import { listProposals, proposalStatus } from '../proposal.ts';
import { h } from './h.ts';

export function proposalsView(): HTMLElement {
  const list = h('ul', { class: 'list' }, h('li', {}, '読み込んでいます…'));
  listProposals()
    .then((items) => {
      list.replaceChildren(
        ...(items.length === 0
          ? [h('li', {}, 'まだ提案はありません')]
          : items.map((p) =>
              h(
                'li',
                {},
                h('span', { class: `badge ${p.state}` }, proposalStatus(p)),
                h(
                  'a',
                  { href: p.html_url, target: '_blank', rel: 'noopener' },
                  `#${String(p.number)} ${p.title}`,
                ),
              ),
            )),
      );
    })
    .catch((e: unknown) => {
      list.replaceChildren(h('li', {}, e instanceof Error ? e.message : '読めませんでした'));
    });
  return h('section', {}, h('h1', {}, '提案'), list);
}
