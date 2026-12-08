import { list, mapValues, record, str, strs } from '../shape.ts';
import { KINDS, type Card, type CharacterBook, type Kind, type Trait } from './types.ts';

/** キャラクターの元データ（data/character.json）の形を確かめる */
export function parseCharacterBook(data: unknown, where = 'キャラクター'): CharacterBook {
  const o = record(data, where);
  return {
    cards: mapValues(record(o.cards, `${where}.cards`), (c, id) =>
      parseCard(c, `${where}.cards.${id}`),
    ),
    origins: list(o.origins, `${where}.origins`).map((t, i) =>
      trait(t, `${where}.origins[${String(i)}]`),
    ),
    fortes: list(o.fortes, `${where}.fortes`).map((t, i) =>
      trait(t, `${where}.fortes[${String(i)}]`),
    ),
    common: strs(o.common, `${where}.common`),
    names: strs(o.names, `${where}.names`),
  };
}

export function parseCard(data: unknown, where: string): Card {
  const o = record(data, where);
  return {
    id: str(o.id, `${where}.id`),
    name: str(o.name, `${where}.name`),
    kind: parseKind(o.kind, `${where}.kind`),
    text: str(o.text, `${where}.text`),
  };
}

export function parseKind(v: unknown, where: string): Kind {
  const found = KINDS.find((k) => k === v);
  if (found === undefined) throw new Error(`${where} は ${KINDS.join('・')} のどれか`);
  return found;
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
