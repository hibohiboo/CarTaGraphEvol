/**
 * 形の分からない値（unknown）を見る小さな道具。
 * JSON の形はスキーマ（@cartagraph/schema）で確かめる。ここはオブジェクトかどうかを見るだけ（#70）。
 */
export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}
