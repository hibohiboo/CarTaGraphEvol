# 0025 読み込みは use と Suspense、送るのは useActionState で書く

- 日付：2026-12-10
- Issue：#78
- 状態：採用

## 決めたこと

- 画面を開いたときの読み込みは、Promise を `useState` で1回だけ作り、`use()` で待つ。読み込み中は `<Suspense>`、失敗は `lib/ErrorBoundary.tsx` が出す（例：`features/proposals/`）。
- ボタンで送る処理（Issue・PR を作る）は `useActionState` で書き、`startTransition` で呼ぶ。送っている途中は `pending` で見る。結果の形と表示は `components/SentStatus.tsx` の1か所に置く。
- `useEffect` の中では読み込まない。lint のルール `cartagraph/no-load-in-effect` が見張る（`await`・`.then`・`.catch`・`.finally`・`fetch`）。

## 理由

- 読み込み中・失敗・成功を、`useState` と `useEffect` で自分で持つと、`load.at === …` の分かれ道が並んで読みにくかった（人間の注文）。
- React 19 には、この3つを React に任せる仕組み（`use`・`Suspense`・`useActionState`）がある。
- 送る処理の結果の形と表示が、白紙の札・気づき・文の直しの3か所に書き写されていた（最重要ルール1）。

## 採らなかった案

- **状態はそのまま、表示を `switch` で分ける**：変更は小さいが、状態を自分で持つことは変わらない。
- **エラーバウンダリに `react-error-boundary` を使う**：自分で書かずに済むが、15行ほどのために依存が増える。
- **`useEffect` と `AbortController` で、画面を離れたら通信を止める**：止めなくても、結果を受け取る画面が無いだけで困らない。

## 見直すとき

- 同じデータを、いくつもの画面で読む・覚えておく必要が出たとき（TanStack Query などを考える）。
