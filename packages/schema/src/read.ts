import { z } from 'zod';

// 誤りの文は日本語で出す
z.config(z.locales.ja());

/** 誤りの場所を「シナリオ.beats.a.byCard.talk.from」の形で書く */
function pathOf(where: string, path: readonly PropertyKey[]): string {
  return path.reduce<string>(
    (s, p) => (typeof p === 'number' ? `${s}[${String(p)}]` : `${s}.${String(p)}`),
    where,
  );
}

/**
 * スキーマで JSON などを読み解く。形が違えば、どこが違うか（where からの道のり）を添えて止まる。
 * 中身のつじつま（行き先があるかなど）は、core の check.ts が見る。
 */
export function read<T extends z.ZodType>(schema: T, data: unknown, where: string): z.output<T> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const lines = r.error.issues.map((i) => `${pathOf(where, i.path)}：${i.message}`);
  throw new Error(lines.join('\n'));
}

/** 形（スキーマ）。読む側が zod を直に読まずに済むように、ここで名前を付ける */
export type Schema<T = unknown> = z.ZodType<T>;

/**
 * 一覧（配列）から、形の合うものだけを取り出す。合わないものは黙って捨てる（外から読む一覧のため）。
 * 配列でなければ undefined。
 */
export function readEach<T extends z.ZodType>(schema: T, data: unknown): z.output<T>[] | undefined {
  if (!Array.isArray(data)) return undefined;
  return data.flatMap((d: unknown) => {
    const r = schema.safeParse(d);
    return r.success ? [r.data] : [];
  });
}
