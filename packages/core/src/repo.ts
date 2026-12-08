/**
 * リポジトリの場所。ここだけに書く（oxlint の cartagraph/no-repo-literal が見張る）。
 * アプリ・lint・設定ファイルのどこからも読むので、何も読み込まない中核に置く（#66）。
 */
export const REPO = {
  owner: 'hibohiboo',
  name: 'CarTaGraphEvol',
} as const;
