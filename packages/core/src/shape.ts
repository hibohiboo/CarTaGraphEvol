/** JSON の形は @cartagraph/schema で確かめる。ここはオブジェクトかどうかを見るだけ（#70） */
export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}
