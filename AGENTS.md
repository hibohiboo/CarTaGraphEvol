# CarTaGraphEvol

遊んだ人の提案で、シナリオが進化していくゲームブック（非同期TRPG）。
本ファイルは、人間と AI エージェント（どのツール・どのモデルでも）の入口である。Claude Code は `CLAUDE.md` からこのファイルを読み込む。

## 最重要ルール

1. **1つのことは1か所に書く（SSOT）。** 下の「どこが正か」の表に従い、同じことを書き写さずにリンクする。見せるページが要るときは、正から作る（ビルドかアプリで読む）。
2. **重複・古い記述に気づいたら、その場で直して報告する。** どちらを正にするか決められないときだけ、止めて人間に聞く。
3. **ルールと設計が食い違ったら止める。** 推測でどちらかを優先せず、食い違いを人間に報告して判断を仰ぐ。
4. **決めるのは人間。** AI は案を2〜3出し、確かめた事実を添えて推奨する。人間の注文は、その Issue に残す。
5. **守り続けることは、検査にする。** 注文の中から「今後もずっと守ること」が出たら、文で書き足すより先に検査（oxlint の専用ルール・シナリオの検査・textlint）にできないかを考える。検査には、きっかけの Issue 番号を書く。言葉づかいのように文脈で決まることは、検査にせず、push の前のレビューで見る（#251）。
6. **作りかけのあいだは、後方互換を考えない。** 前に遊んだ記録や保存の形に合わせた分岐を足さず、作り直す（決定 0068）。
7. **改行コードは LF。**

## どこが正か

| 情報                               | 正（1か所）                                                                             | 見せ方                              |
| ---------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------- |
| シナリオの中身・結果の出どころ     | `scenarios/*.json`                                                                      | アプリの「遊ぶ」                    |
| カード・生まれ・職業・技の覚え方   | `data/character.json`                                                                   | アプリの「遊ぶ」                    |
| 外から読む JSON の形               | `packages/schema/src/`（シナリオとカードは `game/`、GitHub の返事は `github/`）         | エディタの補完（JSON Schema）       |
| 遊び方（ルールブック）             | `apps/web/src/features/rules/Rulebook.tsx`                                              | アプリの「ルール」                  |
| シナリオの書き方                   | `apps/web/src/features/rules/WriterGuide.tsx`                                           | アプリの「ルール」                  |
| GM のしたいことごとの手順          | `apps/web/src/features/rules/gm/GmGuide.tsx`                                            | アプリの「ルール」（GM モードだけ） |
| ルールの見出しと目次               | `apps/web/src/features/rules/contents.ts`                                               | アプリの「ルール」                  |
| 世界観カード（場所・人）とつながり | `data/world.json`                                                                       | GM モードの「世界観」               |
| 出来合いのパーティー               | `data/campaigns.json`                                                                   | アプリの「ベルハイム」              |
| 準備中のシナリオ                   | `data/scenarios.json`                                                                   | アプリの「遊ぶ」                    |
| 提案・やりたいこと・注文           | GitHub Issues                                                                           | アプリの「提案」、GitHub            |
| 守るルールと、そのきっかけ         | `packages/lint/`・`packages/core/src/scenario/check.ts`・`.jscpd.json`・`.textlintrc.*` | 検査の一覧のページ（`checks/`）     |
| 決めた理由と、採らなかった案       | `docs/decisions/`                                                                       | —                                   |
| 言葉の意味と、使わない言い方       | `docs/glossary.md`                                                                      | —                                   |
| 構想（縛りではないメモ）           | `docs/vision.md`                                                                        | —                                   |
| 進め方                             | `docs/process.md`                                                                       | —                                   |
| 遊ぶ人の目で確かめる観点           | `.claude/skills/playtest/SKILL.md`（#179）                                              | `/playtest`                         |
| push の前のレビューの手順          | `.claude/skills/self-review/SKILL.md`（#190）                                           | `/self-review`                      |
| 話の文を AI に読ませる手順         | `.claude/skills/read-story/SKILL.md`（#325）                                            | `/read-story`                       |
| リポジトリの場所                   | `packages/lint/src/repo.ts`                                                             | —                                   |

## コマンド

```sh
npm install          # git フック（.githooks。コミットに Issue 番号を付け、push の前に npm run check を流す。AI の push では、レビューと話の読ませが済んだかも見る）も設定される
npm run dev          # 手元で遊ぶ
npm run check        # lint・整形・textlint・型・テスト・シナリオの検査・書き写しの検査（CI と同じ）
npm run battle -- cellar   # ベルハイムの話の戦闘を、何度も試算する
npm run vrt          # 見た目の比べ合わせ。基準は CI が Playwright のコンテナで撮る（docs/process.md）
```

## ディレクトリ

モノレポ（npm workspaces）。package の間の向きは `packages/lint/src/rules/package-boundary.ts` が正（理由は `docs/decisions/0019`・`0020`）。

- `packages/schema/` … 外から読む JSON の形（zod）と、その読み解き。シナリオとカード（`game/`）と GitHub の返事（`github/`）に分ける。エディタ用の JSON Schema（`json/`）もここから書き出す（`npm run schema:json`）
- `packages/core/` … ゲームの中核。シナリオのつじつまの検査と、遊びの進み方、名簿と冒険の記憶の決まり。動くときは外の package を読まず、形は schema から型だけを読む
- `packages/lint/` … このプロジェクト専用のリントのルール（oxlint の JS プラグイン）と、共通の設定（`oxlintrc.json`。ルートの `.oxlintrc.json` が読む）、リポジトリの場所（`repo.ts`）。どの package も読まない、いちばん下の package。ルールは `src/rules/` に置く
- `apps/web/` … アプリ（Vite＋TypeScript＋React 19）。置き場所と読み込みの向きは `packages/lint/src/rules/layer-direction.ts` が正（理由は `docs/decisions/0006`）。見た目の比べ合わせは `apps/web/vrt/`
- `scenarios/` … シナリオのデータ
- `data/` … キャラクターを作るためのカード・生まれ・職業と、世界観カード、準備中のシナリオ
- `scripts/` … 検査などの小さなスクリプト
- `tests/` … リポジトリ全体のテスト（package のテストは、それぞれの `tests/` に `src/` と同じ形で置く。`docs/decisions/0023`）
- `docs/` … 構想・進め方・決定の記録
