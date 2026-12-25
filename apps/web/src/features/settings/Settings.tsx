import { Suspense, useState, useSyncExternalStore } from 'react';
import { REPO } from '@cartagraph/lint/repo.ts';
import { debugMode, gmMode, subscribeModes } from '../../lib/mode-store.ts';
import { DevLinks } from './DevLinks.tsx';
import { ModeCheck } from './ModeCheck.tsx';
import { storageUse } from '../../lib/memory-store.ts';
import { StorageUse } from './StorageUse.tsx';
import { clearToken, loadToken, saveToken } from '../../lib/token-store.ts';

/** 提案をアプリから送るためのトークンと、GM モード（#168）・デバッグモード（#165）を入れる */
export function Settings() {
  const [token, setToken] = useState(loadToken);
  const debug = useSyncExternalStore(subscribeModes, debugMode.load);
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const [status, setStatus] = useState(() =>
    loadToken() ? 'トークンが入っています' : 'トークンは入っていません',
  );
  const [asked] = useState(() => storageUse().catch(() => undefined));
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
      <h2>保存できる量</h2>
      <Suspense fallback={<p>調べています…</p>}>
        <StorageUse use={asked} />
      </Suspense>
      <h2>GM モード</h2>
      <ModeCheck on={gm} onChange={gmMode.save}>
        シナリオを書く人向けの道具を出す：下のナビの「書く」と、遊んでいる途中のメニューの「場面を直す」。済んだ依頼も受けられ、結末カードは残らない。
      </ModeCheck>
      <h2>デバッグモード</h2>
      <ModeCheck on={debug} onChange={debugMode.save}>
        作る人向けの表示を出す：旅路ボードの場所を押したとき、どこで特徴が見つかったか。提案から足された結果に、その
        Issue の番号。下に、開発向けのページへのリンク。
      </ModeCheck>
      {debug ? <DevLinks /> : null}
    </section>
  );
}
