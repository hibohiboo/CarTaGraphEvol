import { parseCard, parseKind } from '../card/parse.ts';
import type { Kind } from '../card/types.ts';
import { list, mapValues, record, str, strs } from '../shape.ts';
import type { Beat, Outcome, Scenario, SceneCard, Source } from './types.ts';

/**
 * シナリオ（scenarios/*.json）の形を確かめる。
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
  // 応えの無い札は出せないので、「それ以外」の応えは置かない（#40）
  if (o.otherwise !== undefined) {
    throw new Error(`${where}.otherwise は使わない（場面が応えない札は出せない）`);
  }
  if (o.end !== undefined) {
    if (typeof o.end !== 'boolean') throw new Error(`${where}.end は true か false`);
    result.end = o.end;
  }
  return result;
}

function byKind(data: unknown, where: string): Partial<Record<Kind, Outcome>> {
  const result: Partial<Record<Kind, Outcome>> = {};
  for (const [k, v] of Object.entries(record(data, where))) {
    result[parseKind(k, `${where} のキー`)] = outcome(v, `${where}.${k}`);
  }
  return result;
}

function sceneCard(data: unknown, where: string): SceneCard {
  const o = record(data, where);
  return {
    card: parseCard(o.card, `${where}.card`),
    outcome: outcome(o.outcome, `${where}.outcome`),
  };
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

/** 形だけを見る。番号として正しいか（1以上の整数か）は check.ts の has-source が見る */
function source(v: unknown, where: string): Source {
  if (v === 'seed' || typeof v === 'number') return v;
  throw new Error(`${where} は 'seed' か、提案の Issue 番号でなければならない`);
}
