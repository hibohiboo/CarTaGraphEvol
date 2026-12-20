import { useState } from 'react';
import { REPO } from '@cartagraph/lint/repo.ts';
import { loadDebug, saveDebug } from '../../lib/debug-store.ts';
import { clearToken, loadToken, saveToken } from '../../lib/token-store.ts';

/** 提案をアプリから送るためのトークンと、デバッグモード（#165）を入れる */
export function Settings() {
  const [token, setToken] = useState(loadToken);
  const [debug, setDebug] = useState(loadDebug);
  const [status, setStatus] = useState(() =>
    loadToken() ? 'トークンが入っています' : 'トークンは入っていません',
  );
  return (
    <section>
      <h1>設定</h1>
      <p>
        アプリから直に提案を送る・文を直して PR を作るための GitHub
        のトークン。この端末のブラウザにだけ保存します。
      </p>
      <ul>
        <li>Fine-grained personal access token で作る</li>
        <li>Repository access：{REPO.name} だけ</li>
        <li>Permissions：Issues を Read and write（提案を送る）</li>
        <li>
          文を直して PR を作るなら、Contents と Pull requests も Read and
          write（作者だけ。ほかは無し）
        </li>
        <li>有効期限を付ける</li>
      </ul>
      <input
        type="password"
        autoComplete="off"
        placeholder="github_pat_…"
        aria-label="GitHub のトークン"
        value={token}
        onChange={(e) => {
          setToken(e.target.value);
        }}
      />
      <div className="row">
        <button
          type="button"
          onClick={() => {
            saveToken(token);
            setStatus('保存しました');
          }}
        >
          保存
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            clearToken();
            setToken('');
            setStatus('消しました');
          }}
        >
          消す
        </button>
      </div>
      <p className="status">{status}</p>
      <h2>デバッグモード</h2>
      <label className="check">
        <input
          type="checkbox"
          checked={debug}
          onChange={(e) => {
            saveDebug(e.target.checked);
            setDebug(e.target.checked);
          }}
        />
        結末の足跡に、どの札で特徴が見つかったかを出す（#165）。この端末のブラウザにだけ保存します。
      </label>
      <h2>見本帳</h2>
      <p>
        画面の部品を並べたページ：<a href="#/catalog">見本帳を開く</a>
      </p>
      <h2>テストの結果</h2>
      <p>
        このバージョンのテストの結果（#95）：
        <a href={`${import.meta.env.BASE_URL}tests/`}>テストの結果を開く</a>
        （公開したアプリと PR のプレビューで開ける。手元では npm run build と npm run test:report
        のあとの npm run preview で開ける）
      </p>
      <p>
        敵対的テスト（落ちてもマージできるテスト。#155）の結果：
        <a href={`${import.meta.env.BASE_URL}tests/adversarial/`}>敵対的テストの結果を開く</a>
        （敵対的テストがあるときだけ。手元では npm run test:adversarial:report で書き出す）
      </p>
    </section>
  );
}
