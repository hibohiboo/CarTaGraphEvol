import type { Card, Kind } from '../card/types.ts';
import { h } from './h.ts';

const GLYPH: Record<Kind, string> = { 力: '力', 身軽: '軽', 知恵: '知', 話術: '話', 観察: '観' };

/** 札を1枚描く。onclick を渡すと出せる札になる */
export function cardView(
  card: Card,
  opts: { onclick?: () => void; label?: string; disabled?: boolean; note?: string } = {},
): HTMLElement {
  const el = h(
    opts.onclick ? 'button' : 'div',
    { class: `card k-${card.kind}`, ...(opts.onclick ? { onclick: opts.onclick } : {}) },
    h('span', { class: 'card-top' }, h('i', {}, GLYPH[card.kind]), opts.label ?? card.kind),
    h('span', { class: 'card-name' }, card.name),
    h('span', { class: 'card-text' }, card.text),
    opts.note ? h('span', { class: 'card-note' }, opts.note) : null,
  );
  if (opts.disabled) el.setAttribute('disabled', '');
  return el;
}

/** 生まれ・得意などを選ぶための札 */
export function choiceView(
  top: string,
  name: string,
  text: string,
  onclick: () => void,
  note?: string,
): HTMLElement {
  return h(
    'button',
    { class: 'card k-choice', onclick },
    h('span', { class: 'card-top' }, top),
    h('span', { class: 'card-name' }, name),
    h('span', { class: 'card-text' }, text),
    note ? h('span', { class: 'card-note' }, note) : null,
  );
}
