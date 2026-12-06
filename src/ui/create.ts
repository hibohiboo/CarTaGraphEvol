import { cardOf, NAME_MAX, normalizeName } from '../card/character.ts';
import type { Character, CharacterBook } from '../card/types.ts';
import { choiceView } from './card.ts';
import { h } from './h.ts';

/** キャラクターを作る：生まれ → 得意 → 名前 */
export function createView(book: CharacterBook, done: (ch: Character) => void): HTMLElement {
  const root = h('section', { class: 'create' });
  let origin = '';
  let forte = '';

  const cardsNote = (ids: string[]) =>
    ids.map((id) => `${cardOf(book, id).name}（${cardOf(book, id).kind}）`).join('・');

  const stepOrigin = () => {
    root.replaceChildren(
      h('h1', {}, '冒険者の登録'),
      h(
        'p',
        { class: 'lead' },
        '受付で、登録用紙を渡された。最初の欄は「生まれ」。あなたは、どこで育ったのだろう。',
      ),
      h(
        'div',
        { class: 'hand' },
        ...book.origins.map((t) =>
          choiceView(
            '生まれ',
            t.name,
            t.text,
            () => {
              origin = t.id;
              stepForte();
            },
            cardsNote(t.cards),
          ),
        ),
      ),
    );
  };

  const stepForte = () => {
    root.replaceChildren(
      h('h1', {}, '得意なこと'),
      h('p', { class: 'lead' }, '次の欄は「得意」。いちばん自信のあることを書き入れる。'),
      h(
        'div',
        { class: 'hand' },
        ...book.fortes.map((t) =>
          choiceView(
            '得意',
            t.name,
            t.text,
            () => {
              forte = t.id;
              stepName();
            },
            cardsNote(t.cards),
          ),
        ),
      ),
      h('button', { class: 'secondary', onclick: stepOrigin }, '生まれを選び直す'),
    );
  };

  const stepName = () => {
    const input = h('input', {
      type: 'text',
      maxlength: '20',
      placeholder: `名前（${String(NAME_MAX)}文字まで）`,
    });
    const status = h('p', { class: 'status' });
    root.replaceChildren(
      h('h1', {}, '名前'),
      h('p', { class: 'lead' }, '最後の欄は「名前」。ここに書いた名前で、ギルドに呼ばれる。'),
      input,
      h(
        'button',
        {
          onclick: () => {
            const name = normalizeName(input.value);
            if (!name) {
              status.textContent = `名前は1〜${String(NAME_MAX)}文字で書いてください`;
              return;
            }
            done({ name, origin, forte });
          },
        },
        '登録用紙を出す',
      ),
      status,
      h('button', { class: 'secondary', onclick: stepForte }, '得意を選び直す'),
    );
    input.focus();
  };

  stepOrigin();
  return root;
}
