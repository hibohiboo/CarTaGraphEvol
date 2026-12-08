/**
 * JSON などから読んだ unknown の形を確かめる小さな道具。
 * 形が違えば、どこが違うか（where）を添えて投げる。
 */

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

export function record(v: unknown, where: string): Record<string, unknown> {
  if (!isObject(v) || Array.isArray(v)) {
    throw new Error(`${where} はオブジェクトでなければならない`);
  }
  return Object.fromEntries(Object.entries(v));
}

export function list(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${where} は配列でなければならない`);
  return v.map((x: unknown) => x);
}

export function str(v: unknown, where: string): string {
  if (typeof v !== 'string') throw new Error(`${where} は文字列でなければならない`);
  return v;
}

export function strs(v: unknown, where: string): string[] {
  return list(v, where).map((x, i) => str(x, `${where}[${String(i)}]`));
}

export function mapValues<T>(
  o: Record<string, unknown>,
  f: (v: unknown, key: string) => T,
): Record<string, T> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
}
