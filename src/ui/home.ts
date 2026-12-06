import { handOf, traitOf } from '../card/character.ts';
import type { Character, CharacterBook } from '../card/types.ts';
import type { Scenario } from '../scenario/types.ts';
import { cardView, choiceView } from './card.ts';
import { h } from './h.ts';

/** 冒険者証（キャラカード）と、シナリオを選ぶところ */
export function homeView(
  book: CharacterBook,
  ch: Character,
  scenarios: Scenario[],
  coming: { title: string; summary: string }[],
  on: { play: (s: Scenario) => void; remake: () => void },
): HTMLElement {
  return h(
    'section',
    { class: 'home' },
    h(
      'div',
      { class: 'license' },
      h('p', { class: 'license-top' }, '冒険者証'),
      h('p', { class: 'license-name' }, ch.name),
      h(
        'p',
        { class: 'license-meta' },
        `生まれ：${traitOf(book.origins, ch.origin).name}　得意：${traitOf(book.fortes, ch.forte).name}`,
      ),
      h('p', { class: 'lbl' }, '手札'),
      h('div', { class: 'hand' }, ...handOf(book, ch).map((c) => cardView(c))),
    ),
    h('h2', {}, 'シナリオを選ぶ'),
    h(
      'div',
      { class: 'hand' },
      ...scenarios.map((s) =>
        choiceView('シナリオ', s.title, s.summary, () => {
          on.play(s);
        }),
      ),
      ...coming.map((s) => {
        const el = choiceView('準備中', s.title, s.summary, () => undefined);
        el.setAttribute('disabled', '');
        return el;
      }),
    ),
    h('button', { class: 'secondary', onclick: on.remake }, '冒険者を作り直す'),
  );
}
