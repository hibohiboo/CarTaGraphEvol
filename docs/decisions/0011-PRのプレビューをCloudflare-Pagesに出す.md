# 0011 PR のプレビューを Cloudflare Pages に出す

- 日付：2026-12-08
- Issue：#46
- 状態：採用

## 決めたこと

- PR ごとに、CI がビルドを Cloudflare Pages に出し、プレビューの URL を PR にコメントする（push するたびに、同じコメントを書き換える）。
- URL はブランチごとの別名（例：`https://id-46.cartagraphevol.pages.dev`）。プレビューはサイトのルートに置くので、ビルドのときに `BASE_PATH=/` を渡す。
- main は、いままでどおり GitHub Pages に出す。
- シークレット `CLOUDFLARE_API_TOKEN`（Cloudflare Pages の編集）・`CLOUDFLARE_ACCOUNT_ID` が無いとき（Dependabot の PR など）は、プレビューを飛ばす。

## 理由

- PR をマージしないとスマホで確かめられず、確かめてから直すことができない（人間の注文）。
- Cloudflare Pages は、無料枠で転送量の上限が無く、ブランチごとに URL が分かれる。GitHub Actions から上げるので、リポジトリを Cloudflare につなぐ必要が無い。

## 採らなかった案

- **GitHub Pages に PR ごとの版を置く**（gh-pages ブランチに `pr/<番号>/` を作る）：GitHub の中で完結するが、Pages の置き場所の設定を変え、main の出し方も変えることになる。
- **頼んだときだけ AI が置く**：仕組みは要らないが、毎回頼むことになる。
- **Netlify・Vercel**：Netlify は無料枠に転送量とビルドの上限がある。Vercel は無料枠が個人の非商用向け。

## 気をつけること

- プレビューは main とドメインが違うので、冒険者証・トークンなどブラウザに残すものは別になる。プレビューで提案を送るなら、そこでもトークンを入れる。
- プレビューの URL を知っていれば、だれでも開ける。

## 見直すとき

- Cloudflare をやめたくなったとき、または main もプレビューと同じ所に出したくなったとき。
