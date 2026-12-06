import { handOf } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import { currentBeat, fillText, playCard, startPlay, type Play } from '../game.ts';
import { draftProposal, newIssueUrl, postProposal } from '../proposal.ts';
import type { Scenario } from '../scenario/types.ts';
import { loadToken } from '../token.ts';
import { cardView } from './card.ts';
import { h } from './h.ts';

export function playView(
  book: CharacterBook,
  ch: Character,
  scenario: Scenario,
  back: () => void,
): HTMLElement {
  const root = h('section', { class: 'play' });
  const hand = handOf(book, ch);
  let play: Play = startPlay(scenario, ch);
  const fill = (t: string) => fillText(t, book, ch);
  const prose = (lines: string[]) => lines.map((t) => h('p', {}, fill(t)));

  const render = () => {
    const beat = currentBeat(play);
    const put = (card: Card) => () => {
      play = playCard(play, card);
      render();
      window.scrollTo(0, 0);
    };
    root.replaceChildren(
      h('p', { class: 'prog' }, scenario.title),
      play.last
        ? h(
            'div',
            { class: 'outcome' },
            h('p', { class: 'played' }, `「${play.last.card.name}」を出した`),
            ...prose(play.last.outcome.text),
            typeof play.last.outcome.from === 'number'
              ? h('p', { class: 'origin' }, `#${String(play.last.outcome.from)} の提案から`)
              : null,
          )
        : '',
      h('h1', {}, beat.title),
      h('div', { class: 'text' }, ...prose(beat.text)),
      beat.end
        ? endView(play, back, () => {
            play = startPlay(scenario, ch);
            render();
          })
        : h(
            'div',
            {},
            h('p', { class: 'lbl' }, '札を1枚出す'),
            h(
              'div',
              { class: 'hand' },
              ...beat.sceneCards.map((c) =>
                cardView(c.card, { onclick: put(c.card), label: `場面の札・${c.card.kind}` }),
              ),
              ...hand.map((c) =>
                cardView(c, {
                  onclick: put(c),
                  disabled: play.tried.includes(c.id),
                  ...(play.tried.includes(c.id) ? { note: 'この場面では、もう出した' } : {}),
                }),
              ),
            ),
            blankCard(play, hand),
          ),
    );
  };
  render();
  return root;
}

function endView(play: Play, back: () => void, again: () => void): HTMLElement {
  return h(
    'div',
    { class: 'end' },
    h('h2', {}, '足跡'),
    h(
      'ol',
      { class: 'footprints' },
      ...play.footprints.map((f) =>
        h(
          'li',
          {},
          `${play.scenario.beats[f.beatId]?.title ?? f.beatId}：「${f.card.name}」（${f.card.kind}）`,
        ),
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { onclick: again }, 'もう一度'),
      h('button', { class: 'secondary', onclick: back }, '冒険者証へ'),
    ),
  );
}

/** 白紙の札：手札に無いことを書いて出すと、提案になる */
function blankCard(play: Play, hand: Card[]): HTMLElement {
  const details = h(
    'details',
    { class: 'card blank' },
    h(
      'summary',
      {},
      h('span', { class: 'card-top' }, h('i', {}, '白'), '白紙の札'),
      h('span', { class: 'card-name' }, '手札に無いことをする'),
      h(
        'span',
        { class: 'card-text' },
        '書いて出すと、作者への提案になる。取り込まれたら、次からこの場面で出せる札になる。',
      ),
    ),
  );
  const area = h('textarea', { rows: '3', placeholder: 'どうしたい？（1文でよい）' });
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
        const draft = draftProposal(play, hand, wish);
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
    '白紙の札を出す',
  );
  details.append(area, send, status);
  return details;
}
