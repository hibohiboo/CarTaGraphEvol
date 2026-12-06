import { choose, currentScene, startPlay, type Play } from '../game.ts';
import { draftProposal, newIssueUrl, postProposal } from '../proposal.ts';
import type { Scenario } from '../scenario/types.ts';
import { loadToken } from '../token.ts';
import { h } from './h.ts';

export function playView(scenario: Scenario): HTMLElement {
  const root = h('section', { class: 'play' });
  let play: Play = startPlay(scenario);

  const render = () => {
    const scene = currentScene(play);
    root.replaceChildren(
      h('h1', {}, scenario.title),
      h('div', { class: 'text' }, ...scene.text.map((t) => h('p', {}, t))),
      scene.end
        ? h(
            'div',
            { class: 'choices' },
            h('p', { class: 'end' }, '― おしまい ―'),
            h(
              'button',
              {
                onclick: () => {
                  play = startPlay(scenario);
                  render();
                },
              },
              'はじめから',
            ),
          )
        : h(
            'div',
            { class: 'choices' },
            ...scene.choices.map((c) =>
              h(
                'button',
                {
                  onclick: () => {
                    play = choose(play, c);
                    render();
                    window.scrollTo(0, 0);
                  },
                },
                c.label,
                typeof c.from === 'number'
                  ? h('span', { class: 'origin' }, `#${String(c.from)} の提案から`)
                  : null,
              ),
            ),
          ),
      proposalForm(play),
    );
  };
  render();
  return root;
}

function proposalForm(play: Play): HTMLElement {
  const details = h('details', { class: 'proposal' }, h('summary', {}, 'ここで別のことをしたい'));
  const area = h('textarea', { rows: '4', placeholder: 'どうしたい？（1文でよい）' });
  const status = h('p', { class: 'status' });
  const send = h(
    'button',
    {
      onclick: () => {
        const wish = area.value.trim();
        if (!wish) {
          status.textContent = 'したいことを書いてください';
          return;
        }
        const draft = draftProposal(play, wish);
        const token = loadToken();
        if (!token) {
          window.open(newIssueUrl(draft), '_blank', 'noopener');
          status.textContent =
            'トークンが無いので、GitHub の画面で送ってください（「設定」で入れると、ここから送れます）';
          return;
        }
        send.setAttribute('disabled', '');
        status.textContent = '送っています…';
        postProposal(draft, token)
          .then((issue) => {
            area.value = '';
            status.replaceChildren(
              '送りました：',
              h(
                'a',
                { href: issue.html_url, target: '_blank', rel: 'noopener' },
                `#${String(issue.number)}`,
              ),
            );
          })
          .catch((e: unknown) => {
            status.textContent = e instanceof Error ? e.message : '送れませんでした';
          })
          .finally(() => {
            send.removeAttribute('disabled');
          });
      },
    },
    '提案を送る',
  );
  details.append(area, send, status);
  return details;
}
