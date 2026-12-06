import { REPO } from '../config.ts';
import { clearToken, loadToken, saveToken } from '../token.ts';
import { h } from './h.ts';

export function settingsView(): HTMLElement {
  const input = h('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_…' });
  input.value = loadToken();
  const status = h(
    'p',
    { class: 'status' },
    loadToken() ? 'トークンが入っています' : 'トークンは入っていません',
  );
  return h(
    'section',
    {},
    h('h1', {}, '設定'),
    h(
      'p',
      {},
      'アプリから直に提案を送るための GitHub のトークン。この端末のブラウザにだけ保存します。',
    ),
    h(
      'ul',
      {},
      h('li', {}, 'Fine-grained personal access token で作る'),
      h('li', {}, `Repository access：${REPO.name} だけ`),
      h('li', {}, 'Permissions：Issues を Read and write（ほかは無し）'),
      h('li', {}, '有効期限を付ける'),
    ),
    input,
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          onclick: () => {
            saveToken(input.value);
            status.textContent = '保存しました';
          },
        },
        '保存',
      ),
      h(
        'button',
        {
          class: 'secondary',
          onclick: () => {
            clearToken();
            input.value = '';
            status.textContent = '消しました';
          },
        },
        '消す',
      ),
    ),
    status,
  );
}
