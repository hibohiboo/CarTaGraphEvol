import scenarioJson from '../scenarios/kiri-no-watashiba.json';
import { parseScenario } from './scenario/parse.ts';
import './style.css';
import { h } from './ui/h.ts';
import { playView } from './ui/play.ts';
import { proposalsView } from './ui/proposals.ts';
import { rulesView } from './ui/rules.ts';
import { settingsView } from './ui/settings.ts';

const scenario = parseScenario(scenarioJson);

const routes: Record<string, { label: string; view: () => HTMLElement }> = {
  '#/': { label: '遊ぶ', view: () => playView(scenario) },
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
