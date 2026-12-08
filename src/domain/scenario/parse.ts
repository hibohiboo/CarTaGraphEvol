import { parseCard, parseKind } from '../card/parse.ts';
import type { Kind } from '../card/types.ts';
import { list, mapValues, record, str, strs } from '../shape.ts';
import {
  DEALT_GROUPS,
  type Beat,
  type Dealt,
  type Outcome,
  type Scenario,
  type SceneCard,
  type Source,
} from './types.ts';

/**
 * シナリオ（scenarios/*.json）の形を確かめる。
 * 中身のつじつま（行き先があるかなど）は check.ts が見る。
 */
export function parseScenario(data: unknown, where = 'シナリオ'): Scenario {
  const o = record(data, where);
  const result: Scenario = {
    id: str(o.id, `${where}.id`),
    title: str(o.title, `${where}.title`),
    summary: str(o.summary, `${where}.summary`),
    start: str(o.start, `${where}.start`),
    beats: mapValues(record(o.beats, `${where}.beats`), (b, id) => beat(b, `${where}.beats.${id}`)),
  };
  if (o.limit !== undefined) {
    const l = record(o.limit, `${where}.limit`);
    result.limit = {
      hurt: count(l.hurt, `${where}.limit.hurt`),
      to: str(l.to, `${where}.limit.to`),
    };
  }
  return result;
}

/** 1以上の整数 */
function count(v: unknown, where: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) {
    throw new Error(`${where} は1以上の整数でなければならない`);
  }
  return v;
}

function dealt(data: unknown, where: string): Dealt {
  const o = record(data, where);
  const group = DEALT_GROUPS.find((g) => g === o.group);
  if (group === undefined) throw new Error(`${where}.group は ${DEALT_GROUPS.join('・')} のどれか`);
  return { group, card: parseCard(o.card, `${where}.card`) };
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
  if (o.situation !== undefined) result.situation = strs(o.situation, `${where}.situation`);
  if (o.deal !== undefined) {
    result.deal = list(o.deal, `${where}.deal`).map((d, i) =>
      dealt(d, `${where}.deal[${String(i)}]`),
    );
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
  const result: SceneCard = {
    card: parseCard(o.card, `${where}.card`),
    outcome: outcome(o.outcome, `${where}.outcome`),
  };
  if (o.after !== undefined) result.after = str(o.after, `${where}.after`);
  if (o.when !== undefined) {
    const w = record(o.when, `${where}.when`);
    result.when = {};
    if (w.has !== undefined) result.when.has = strs(w.has, `${where}.when.has`);
    if (w.lacks !== undefined) result.when.lacks = strs(w.lacks, `${where}.when.lacks`);
  }
  return result;
}

function outcome(data: unknown, where: string, nested = false): Outcome {
  const o = record(data, where);
  const result: Outcome = {
    text: strs(o.text, `${where}.text`),
    from: source(o.from, `${where}.from`),
  };
  if (o.to !== undefined) result.to = str(o.to, `${where}.to`);
  if (o.hurt !== undefined) result.hurt = count(o.hurt, `${where}.hurt`);
  if (o.gain !== undefined) {
    result.gain = list(o.gain, `${where}.gain`).map((d, i) =>
      dealt(d, `${where}.gain[${String(i)}]`),
    );
  }
  if (o.lose !== undefined) result.lose = strs(o.lose, `${where}.lose`);
  if (o.roll !== undefined) {
    if (nested) throw new Error(`${where}.roll：判定に失敗した応えに、判定は重ねない`);
    const r = record(o.roll, `${where}.roll`);
    const target = r.target;
    if (typeof target !== 'number' || !Number.isInteger(target) || target < 2 || target > 12) {
      throw new Error(`${where}.roll.target は 2〜12 の整数でなければならない`);
    }
    result.roll = { target, failure: outcome(r.failure, `${where}.roll.failure`, true) };
  }
  return result;
}

/** 形だけを見る。番号として正しいか（1以上の整数か）は check.ts の has-source が見る */
function source(v: unknown, where: string): Source {
  if (v === 'seed' || typeof v === 'number') return v;
  throw new Error(`${where} は 'seed' か、提案の Issue 番号でなければならない`);
}
