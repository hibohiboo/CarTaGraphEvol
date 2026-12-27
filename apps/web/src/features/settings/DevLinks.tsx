const base = import.meta.env.BASE_URL;

/**
 * 開発向けのページへのリンク。デバッグモードのときだけ出す（#167）。
 * テストの結果（#95）・敵対的テストの結果（#155）・検査の一覧（#167）は、ビルドで書き出す裏側のページ
 */
export function DevLinks() {
  return (
    <>
      <h2>開発向け</h2>
      <ul>
        <li>
          <a href="#/catalog">見本帳</a>：画面の部品を並べたページ
        </li>
        <li>
          <a href={`${base}tests/`}>テストの結果</a>：このバージョンのテスト（手元では npm run build
          と npm run test:report のあとの npm run preview で開ける）
        </li>
        <li>
          <a href={`${base}tests/adversarial/`}>敵対的テストの結果</a>
          ：落ちてもマージできるテスト（あるときだけ。手元では npm run test:adversarial:report）
        </li>
        <li>
          <a href={`${base}checks/`}>検査の一覧</a>
          ：シナリオとカードの検査、コードの検査と、そのきっかけ
        </li>
      </ul>
    </>
  );
}
