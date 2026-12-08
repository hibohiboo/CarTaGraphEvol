/**
 * リポジトリの場所。ここだけに書く（oxlint の cartagraph/no-repo-literal が見張る）。
 * リポジトリを見張る lint のルールと一緒に置く。lint は何も読み込まない、いちばん下の package（#66）。
 */
export const REPO = {
  owner: 'hibohiboo',
  name: 'CarTaGraphEvol',
} as const;
