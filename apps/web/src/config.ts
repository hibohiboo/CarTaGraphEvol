export const PROPOSAL_LABEL = '提案';

export const REPORT_LABEL = '気づき';

/** CI が VITE_COMMIT に入れる。テストなど Vite の外でも読むので、import.meta.env が無くても動くようにする */
const env: Partial<Record<string, unknown>> =
  (import.meta as { env?: Record<string, unknown> }).env ?? {};
export const COMMIT = typeof env.VITE_COMMIT === 'string' ? env.VITE_COMMIT : '';
