# 0036 テストの名前は @babel/parser で読む

- 日付：2026-12-10
- Issue：#113
- 状態：採用

## 決めたこと

- PR に足した・変えたテストの名前を書くとき（`scripts/test-titles.ts`）、テストのファイルは `@babel/parser`（8 系）で構文だけ読む。
- 開発用の依存（`devDependencies`）に足す。textlint の下には 7 系が残り、2つの版が入る。`textlint-rule-prh`（いちばん新しい 6.1.1 も）が `^7` を求めるため。npm は使う側ごとに版を置くのでぶつからず、大きさも小さいので、そのままにする（人間の判断）。
- 初めは textlint の下と同じ 7 系にしたが、Dependabot がメジャー版も上げてくるので、その PR へ混ざる前に 8 系へ上げた（人間が推奨を採った）。

## 確かめたこと

- **TypeScript の Compiler API** は、TypeScript 5.x までは npm の `typescript` から使えた（`ts.createSourceFile` で読み、`ts.forEachChild` でたどる）。このリポジトリの TypeScript は 7 系（Go で書き直した版）。`typescript` の本体（`exports` の `"."`）は `lib/version.cjs` だけを返し、Compiler API が無い。代わりに `typescript/unstable/sync`・`unstable/ast` などがあるが、名前のとおり不安定版なので使わない。
- `@babel/parser` と `oxc-parser` を、このリポジトリのテストのファイル 34 本で比べた（手元、20 回の平均）。

|                    | @babel/parser 7                  | oxc-parser 0.162                                                              |
| ------------------ | -------------------------------- | ----------------------------------------------------------------------------- |
| 34 本を読む時間    | 約 9.5 ms                        | 約 4.2 ms                                                                     |
| 作り               | JS だけ                          | Rust のネイティブ（OS・CPU ごとの optional な依存。無い環境では WebAssembly） |
| 入る大きさ         | 約 0.6 MB                        | 約 6 MB（本体＋ Linux x64 の分）                                              |
| AST の形           | Babel 流（`StringLiteral` など） | ESTree 流（`Literal` など）                                                   |
| 位置（start・end） | JS の文字列の位置                | JS の文字列の位置（日本語の名前でもずれないことを確かめた）                   |
| このリポジトリに   | もう入っていた（textlint の下）  | 入っていない（oxlint の `@oxc-project/types` だけ）                           |

- `@babel/parser` の 8 系（8.1.6）も、7 系と同じ使い方で読めた（約 8.5 ms）。8 系に上げて、型・リント・テストが通り、#112 に当てた結果も 7 系と同じだった。

## 理由

- 速さの違いは数 ms で、CI の1回に効かない。
- JS だけで動くので、OS ごとの依存が増えず、package-lock.json の変わりも小さい。

## 採らなかった案

- **oxc-parser**：速く、oxlint と同じ系統だが、ネイティブの依存が増える。テストのファイルが何百本にもなって遅くなったら、替える。
- **TypeScript 5.x を別名で入れる（`typescript5@npm:typescript@5`）・ts-morph**：慣れた Compiler API が使えるが、TypeScript が2つ入る。型の情報までは要らない。
- **TypeScript 7 の unstable の API**：不安定版。安定したら見直す。
- **7 系に留める（Dependabot でメジャー版を除く）**：版は1つになるが、除いたことを覚えておく手間が残る。
- **npm の overrides で textlint の下も 8 系にそろえる**：版は1つになる。ただ、7 系を前提にした textlint のルールの壊れるおそれがある。
- **正規表現で読む**：`${}` の入った名前や入れ子の describe で崩れやすい。
