import type { Choice, Origin, Scenario, Scene } from './types.ts';

/**
 * JSON から読んだシナリオの形を確かめる。形が違えば、どこが違うかを添えて投げる。
 * 中身のつじつま（行き先があるかなど）は check.ts が見る。
 */
export function parseScenario(data: unknown, where = 'シナリオ'): Scenario {
  const o = record(data, where);
  const scenes = record(o.scenes, `${where}.scenes`);
  return {
    id: str(o.id, `${where}.id`),
    title: str(o.title, `${where}.title`),
    start: str(o.start, `${where}.start`),
    scenes: Object.fromEntries(
      Object.entries(scenes).map(([id, s]) => [id, scene(s, `${where}.scenes.${id}`)]),
    ),
  };
}

function scene(data: unknown, where: string): Scene {
  const o = record(data, where);
  const result: Scene = {
    text: list(o.text, `${where}.text`).map((t, i) => str(t, `${where}.text[${String(i)}]`)),
    choices: list(o.choices, `${where}.choices`).map((c, i) =>
      choice(c, `${where}.choices[${String(i)}]`),
    ),
  };
  if (o.end !== undefined) {
    if (typeof o.end !== 'boolean') throw new Error(`${where}.end は true か false`);
    result.end = o.end;
  }
  return result;
}

function choice(data: unknown, where: string): Choice {
  const o = record(data, where);
  return {
    label: str(o.label, `${where}.label`),
    to: str(o.to, `${where}.to`),
    from: origin(o.from, `${where}.from`),
  };
}

/** 形だけを見る。番号として正しいか（1以上の整数か）は check.ts の choice-has-origin が見る */
function origin(v: unknown, where: string): Origin {
  if (v === 'seed' || typeof v === 'number') return v;
  throw new Error(`${where} は 'seed' か、提案の Issue 番号でなければならない`);
}

function record(v: unknown, where: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new Error(`${where} はオブジェクトでなければならない`);
  }
  return Object.fromEntries(Object.entries(v));
}

function list(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${where} は配列でなければならない`);
  return v.map((x: unknown) => x);
}

function str(v: unknown, where: string): string {
  if (typeof v !== 'string') throw new Error(`${where} は文字列でなければならない`);
  return v;
}
