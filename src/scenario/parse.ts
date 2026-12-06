import { KINDS, type Card, type CharacterBook, type Kind, type Trait } from '../card/types.ts';
import type { Beat, Outcome, Scenario, SceneCard, Source } from './types.ts';

/**
 * JSON から読んだデータの形を確かめる。形が違えば、どこが違うかを添えて投げる。
 * 中身のつじつま（行き先があるかなど）は check.ts が見る。
 */
export function parseScenario(data: unknown, where = 'シナリオ'): Scenario {
  const o = record(data, where);
  return {
    id: str(o.id, `${where}.id`),
    title: str(o.title, `${where}.title`),
    summary: str(o.summary, `${where}.summary`),
    start: str(o.start, `${where}.start`),
    beats: mapValues(record(o.beats, `${where}.beats`), (b, id) => beat(b, `${where}.beats.${id}`)),
  };
}

export function parseCharacterBook(data: unknown, where = 'キャラクター'): CharacterBook {
  const o = record(data, where);
  return {
    cards: mapValues(record(o.cards, `${where}.cards`), (c, id) => card(c, `${where}.cards.${id}`)),
    origins: list(o.origins, `${where}.origins`).map((t, i) =>
      trait(t, `${where}.origins[${String(i)}]`),
    ),
    fortes: list(o.fortes, `${where}.fortes`).map((t, i) =>
      trait(t, `${where}.fortes[${String(i)}]`),
    ),
    common: strs(o.common, `${where}.common`),
  };
}

function beat(data: unknown, where: string): Beat {
  const o = record(data, where);
  const result: Beat = {
    title: str(o.title, `${where}.title`),
    text: strs(o.text, `${where}.text`),
    sceneCards: list(o.sceneCards, `${where}.sceneCards`).map((s, i) =>
      sceneCard(s, `${where}.sceneCards[${String(i)}]`),
    ),
    byCard: mapValues(record(o.byCard, `${where}.byCard`), (x, id) =>
      outcome(x, `${where}.byCard.${id}`),
    ),
    byKind: byKind(o.byKind, `${where}.byKind`),
  };
  if (o.otherwise !== undefined) result.otherwise = outcome(o.otherwise, `${where}.otherwise`);
  if (o.end !== undefined) {
    if (typeof o.end !== 'boolean') throw new Error(`${where}.end は true か false`);
    result.end = o.end;
  }
  return result;
}

function byKind(data: unknown, where: string): Partial<Record<Kind, Outcome>> {
  const result: Partial<Record<Kind, Outcome>> = {};
  for (const [k, v] of Object.entries(record(data, where))) {
    result[kind(k, `${where} のキー`)] = outcome(v, `${where}.${k}`);
  }
  return result;
}

function sceneCard(data: unknown, where: string): SceneCard {
  const o = record(data, where);
  return { card: card(o.card, `${where}.card`), outcome: outcome(o.outcome, `${where}.outcome`) };
}

function outcome(data: unknown, where: string): Outcome {
  const o = record(data, where);
  const result: Outcome = {
    text: strs(o.text, `${where}.text`),
    from: source(o.from, `${where}.from`),
  };
  if (o.to !== undefined) result.to = str(o.to, `${where}.to`);
  return result;
}

function card(data: unknown, where: string): Card {
  const o = record(data, where);
  return {
    id: str(o.id, `${where}.id`),
    name: str(o.name, `${where}.name`),
    kind: kind(o.kind, `${where}.kind`),
    text: str(o.text, `${where}.text`),
  };
}

function trait(data: unknown, where: string): Trait {
  const o = record(data, where);
  return {
    id: str(o.id, `${where}.id`),
    name: str(o.name, `${where}.name`),
    text: str(o.text, `${where}.text`),
    cards: strs(o.cards, `${where}.cards`),
  };
}

/** 形だけを見る。番号として正しいか（1以上の整数か）は check.ts の has-source が見る */
function source(v: unknown, where: string): Source {
  if (v === 'seed' || typeof v === 'number') return v;
  throw new Error(`${where} は 'seed' か、提案の Issue 番号でなければならない`);
}

function kind(v: unknown, where: string): Kind {
  const found = KINDS.find((k) => k === v);
  if (found === undefined) throw new Error(`${where} は ${KINDS.join('・')} のどれか`);
  return found;
}

function mapValues<T>(
  o: Record<string, unknown>,
  f: (v: unknown, key: string) => T,
): Record<string, T> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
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

function strs(v: unknown, where: string): string[] {
  return list(v, where).map((x, i) => str(x, `${where}[${String(i)}]`));
}
