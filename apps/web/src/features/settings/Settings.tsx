import { Suspense, useState, useSyncExternalStore } from 'react';
import { REPO } from '@cartagraph/lint/repo.ts';
import { debugMode, gmMode, subscribeModes } from '../../lib/mode-store.ts';
import { Help } from '../../components/guide/Help.tsx';
import { DevLinks } from './DevLinks.tsx';
import { ModeCheck } from './ModeCheck.tsx';
import { storageUse } from '../../lib/memory-store.ts';
import { StorageUse } from './StorageUse.tsx';
import { clearToken, loadToken, saveToken } from '../../lib/token-store.ts';

/** よく使うものを上に置き、説明は「？」にしまう（#241） */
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
      <ModeCheck name="GM モード" on={gm} onChange={gmMode.save}>
        シナリオを書く人向けの道具を出す：下のナビの「シナリオ編集」「世界観」と、遊んでいる途中のメニューの「シーンを直す」。「遊ぶ」には、前の依頼を試せる「冒険者の酒場」も出る。済んだ依頼も受けられ、結末カードは残らない（ベルハイムでは残る）。冒険者が亡くなっても、名簿に残る。したいことごとの手順は、「ルール」の先頭に出る。
      </ModeCheck>
      <ModeCheck name="デバッグモード" on={debug} onChange={debugMode.save}>
        作る人向けの表示を出す：旅路ボードの場所を押したとき、どこで特徴が見つかったか。提案から足された結果に、その
        Issue
        の番号。ベルハイムに、四人の経験点と冒険の記憶を消す「はじめから」。いちばん下に、開発向けのページへのリンク。
      </ModeCheck>
      <Help about="GitHub のトークン" head={<h2>GitHub のトークン</h2>}>
        <p>
          アプリから直に提案を送る・直したものの PR
          を作るために使う。この端末のブラウザにだけ保存する。
        </p>
        <ul>
          <li>Fine-grained personal access token で作る</li>
          <li>Repository access：{REPO.name} だけ</li>
          <li>Permissions：Issues を Read and write（提案を送る）</li>
          <li>
            PR を作るなら、Contents と Pull requests も Read and write（作者だけ。ほかは無し）
          </li>
          <li>有効期限を付ける</li>
        </ul>
      </Help>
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
      <Help about="保存できる量" head={<h2>保存できる量</h2>}>
        <p>冒険者証の「冒険の記憶」で、要らない記憶を消せる。</p>
      </Help>
      <Suspense fallback={<p>調べています…</p>}>
        <StorageUse use={asked} />
      </Suspense>
      {debug ? <DevLinks /> : null}
    </section>
  );
}
