import { clearCharacter, loadCharacter, saveCharacter } from './card/store.ts';
import { book, coming, scenarios } from './data.ts';
import './style.css';
import { createView } from './ui/create.ts';
import { h } from './ui/h.ts';
import { homeView } from './ui/home.ts';
import { playView } from './ui/play.ts';
import { proposalsView } from './ui/proposals.ts';
import { rulesView } from './ui/rules.ts';
import { settingsView } from './ui/settings.ts';

/** 「遊ぶ」：キャラクターがいなければ作る。いれば冒険者証からシナリオを選ぶ */
function adventureView(): HTMLElement {
  const root = h('div');
  const show = () => {
    const ch = loadCharacter(book);
    if (!ch) {
      root.replaceChildren(
        createView(book, (made) => {
          saveCharacter(made);
          show();
        }),
      );
      return;
    }
    root.replaceChildren(
      homeView(book, ch, scenarios, coming, {
        play: (s) => {
          root.replaceChildren(playView(book, ch, s, show));
          window.scrollTo(0, 0);
        },
        remake: () => {
          if (window.confirm(`${ch.name}の冒険者証を破いて、作り直しますか？`)) {
            clearCharacter();
            show();
          }
        },
      }),
    );
  };
  show();
  return root;
}

const routes: Record<string, { label: string; view: () => HTMLElement }> = {
  '#/': { label: '遊ぶ', view: adventureView },
  '#/proposals': { label: '提案', view: proposalsView },
  '#/rules': { label: 'ルール', view: rulesView },
  '#/settings': { label: '設定', view: settingsView },
};

const app = document.querySelector('#app');
if (!app) throw new Error('#app がありません');

const main = h('main');
const nav = h('nav');
app.append(main, nav);

function render() {
  const key = location.hash in routes ? location.hash : '#/';
  const route = routes[key];
  if (!route) return;
  main.replaceChildren(route.view());
  nav.replaceChildren(
    ...Object.entries(routes).map(([hash, r]) =>
      h('a', { href: hash, ...(hash === key ? { 'aria-current': 'page' } : {}) }, r.label),
    ),
  );
}

window.addEventListener('hashchange', render);
render();
