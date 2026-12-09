# 0020 JSON の形は、schema の package（zod）を正にする

- 日付：2026-12-08
- Issue：#70
- 状態：採用（#81 で、GitHub の返事の形も置くことにし、用途ごとのディレクトリに分けた。下の「書き足し」）

## 決めたこと

- シナリオと札の JSON の形は、`packages/schema` に zod 4 で書く。ここが形のただ1つの正。
  - JSON を読み解く関数（`parseScenario`・`parseCharacterBook`・`parseComing`・`parseReportState`）も、ここに置く。
  - 知らない項目はエラーにする（strictObject）。誤りの文は日本語で、場所を `シナリオ.beats.a.byCard.talk.from` の形で添える。
  - エディタ用の JSON Schema を `packages/schema/json/` に書き出す（`npm run schema:json`）。古くなっていないかはテストが見る。どのファイルに当てるかは `.vscode/settings.json`。
- core は schema から型だけを読む（`import type`）。動くときに zod を読み込まない。
- 決まり（lint の package-boundary）を「core のコードは、動くときに外の package を読まない。schema からは型だけを読める」に言い直した。読み込みの向きは lint ← schema ← core ← web。
- 手書きの読み解き（`parse.ts`）を消した。`shape.ts` は、オブジェクトかどうかを見る `isObject` だけ残した。
- 気づきの Issue から状態を読む処理は分けた。取り出しは core の `reportJson`、形の確かめは schema の `parseReportState` が担う。目印の文字列は core だけに置く。

## 理由

- 足りないもの（判定の修正など）を足すと、JSON の形が増える。手書きの読み解きは、形を足すたびに型と2か所を直す必要があった。
- 中核が動くときに外の package を読まない決まりを、例外なしで守る（人間の注文）。
- zod よりよいライブラリが出たら、直すのは schema だけで済むようにする（人間の注文）。
- 形を書く場所を1か所にする（SSOT、人間の注文）。

## 採らなかった案

- **core の型を正にし、schema はその型に合っているかを調べる**：決まりと入れ替えやすさは守れるが、形が2か所になり、SSOT が崩れる。
- **JSON Schema を正にし、型と検査を生成する**：特定のライブラリや言語にしばられないが、生成の手順と、JSON Schema を手で書く手間がいまの規模では重い。
- **core に zod を直に入れる**：いちばん単純だが、決まりに例外ができ、入れ替えにくい。
- **valibot**：小さいが、JSON Schema の書き出しに別の package が要る。zod 4 は本体で書き出せる。

## 書き足し（#81）

- schema には、シナリオと札だけでなく、外から読む JSON の形を置く（人間の注文）。
  - `game/`：シナリオ・札・気づきの状態（`card.ts`・`scenario.ts`・`report.ts`）。知らない項目はエラーにする（strictObject）。JSON Schema の書き出しはこれだけを見る。
  - `github/`：GitHub の REST API の返事。使う項目だけを書き、ほかの項目は無視する（z.object）。GitHub が項目を足しても読めなくならないようにするため。
  - `read.ts`（日本語の誤りの文・読み解き・一覧から形の合うものだけを取り出す `readEach`）は共通なので、ルートに置く。
- 手で `typeof` を重ねて確かめていた GitHub の返事（アプリの `lib/github.ts`、`scripts/vrt-baseline*.ts`）は、この形で読む。core の `toProposalSummary` は消し、core は提案の一覧の型だけを読む。

## 見直すとき

- アプリの大きさが気になったとき：zod を入れて、ビルドが約 92KB（gzip で約 26KB）増えた。zod/mini に替えると小さくできる見込み。
- 入れ替えたいライブラリが、zod と違う形の型を作るとき（core 側の直しが要る）。
