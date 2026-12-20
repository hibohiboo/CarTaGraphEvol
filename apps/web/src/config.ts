/** 提案の Issue に付けるラベル */
export const PROPOSAL_LABEL = '提案';

/** 遊ぶ画面の「気づき」から送る Issue に付けるラベル（#58） */
export const REPORT_LABEL = '気づき';

/**
 * アプリのバージョン：ビルドしたコミット（CI が VITE_COMMIT に入れる。手元のビルドでは空）。
 * テストなど Vite の外でも読むので、import.meta.env が無くても動くようにする
 */
const env: Partial<Record<string, unknown>> =
  (import.meta as { env?: Record<string, unknown> }).env ?? {};
export const COMMIT = typeof env.VITE_COMMIT === 'string' ? env.VITE_COMMIT : '';
