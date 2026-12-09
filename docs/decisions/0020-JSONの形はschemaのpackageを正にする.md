# 0020 JSON の形は、schema の package（zod）を正にする

- 日付：2026-12-08
- Issue：#70
- 状態：採用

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

## 見直すとき

- アプリの大きさが気になったとき：zod を入れて、ビルドが約 92KB（gzip で約 26KB）増えた。zod/mini に替えると小さくできる見込み。
- 入れ替えたいライブラリが、zod と違う形の型を作るとき（core 側の直しが要る）。
