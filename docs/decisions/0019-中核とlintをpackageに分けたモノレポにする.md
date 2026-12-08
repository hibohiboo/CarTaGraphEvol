# 0019 中核と lint を package に分けた、TypeScript のモノレポにする

- 日付：2026-12-08
- Issue：#66
- 状態：採用

## 決めたこと

- npm workspaces のモノレポにする。
  - `packages/core`：ゲームの中核（札とシナリオの形・読み解き・検査、遊びの進み方）。lint の検査を受ける（devDependencies）が、コードは外の package を読まない。
  - `packages/lint`：専用の lint のルールと、oxlint の共通の設定（`oxlintrc.json`）、リポジトリの場所（`repo.ts`）。どの package も読まない、いちばん下の package。根の `.oxlintrc.json` がこの設定を読み、リポジトリ全体を同じ決まりで一度に検査する。
  - `apps/web`：React のアプリ。
  - `scenarios/`・`data/`・`docs/`・`scripts/`・リポジトリ全体のテスト（`tests/`）は根に置く。prettier・textlint・vitest も根でまとめて流す。
- package の間の向きは lint ← core、lint ← web、core ← web（矢印の先を読む）とし、lint のルール `package-boundary` で見張る。package の外へは相対パスで出ず、`@cartagraph/…` の名前で読む（根のデータは相対パスで読める）。
- 中核の型には、DOM と Node を入れない（`packages/core/tsconfig.json`）。
- この後、読み解きをスキーマ（valibot か zod）に置き換える（A、別の Issue）。スキーマは中核の中に置き、別の package にはしない。

## 理由

- 足りないもの（判定の修正・回復・倒れる札など）を足すと、中核が育つ。アプリから切り出し、純粋に保てる形にしておく。
- lint を package にすると、どの package も同じ決まりで検査できる（人間の注文）。
- lint は検査の道具なので、いちばん下に置く。ゲームの中核が変わっても、lint は変わらない（人間の注文）。リポジトリの場所（REPO）は、それを見張るルール（no-repo-literal）と同じ package の lint で持つ。
- npm のままにしたのは、乗り換えの手間とリスクを避けるため。

## 採らなかった案

- **Rust + WebAssembly の中核にする**（[tabifuda](https://github.com/hibohiboo/tabifuda) のように）：serde で読み解きが減り、enum で扱い漏れを防げる。一方で、次の手間がかかる。
  - CI・プレビュー・VRT のすべてに Rust と wasm-pack が要る。
  - TypeScript の中核を直に読む仕組み（ルールの一覧・検査と再現のスクリプト・アプリで文を直す）を作り直すことになる。
  - 言葉が2つになる。
    中核は約1,300行、読み解きは約140行で、まだ見合わない。
- **スキーマを先にする（A → B）**：小さく始められるが、あとで動かし直しになる。
- **pnpm にする**：いまの規模では利が小さい。
- **スキーマを別の package にする**：使うのは中核とアプリだけで、中核の型と一緒に変わる。

## 見直すとき

- Rust にするきっかけ：戦闘を何千回も流して釣り合いを調べたくなったとき、中核をサーバーやコマンドラインと分け合うとき、中核が数千行を超えたとき。
- スキーマだけを使う道具（別のシナリオ編集の道具・サーバー）が出たら、スキーマを package に切り出す。
