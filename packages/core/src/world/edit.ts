import type { World, WorldCard, WorldLink } from './world.ts';

export const WORLD_FILE = 'data/world.json';

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const byId = (cards: WorldCard[], id: string) => cards.find((c) => c.id === id);

const has = (links: WorldLink[], l: WorldLink): boolean => links.some((x) => same(x, l));

const written = (
  c: WorldCard,
  key: 'more' | 'secret' | 'look' | 'habit' | 'want',
): Partial<WorldCard> => (c[key]?.trim() ? { [key]: c[key] } : {});

/** 項目の順が違うだけで「直した」と数えないように、schema の順にそろえる（#239） */
const inSchemaOrder = (c: WorldCard): WorldCard => ({
  id: c.id,
  kind: c.kind,
  name: c.name,
  ...(c.in ? { in: c.in } : {}),
  text: c.text,
  ...written(c, 'more'),
  ...written(c, 'secret'),
  ...written(c, 'look'),
  ...written(c, 'habit'),
  ...written(c, 'want'),
  tags: c.tags,
  ...(c.campaign ? { campaign: c.campaign } : {}),
  ...(c.seed ? { seed: c.seed } : {}),
});

export const withCard = (w: World, card: WorldCard): World => ({
  ...w,
  cards: byId(w.cards, card.id)
    ? w.cards.map((c) => (c.id === card.id ? inSchemaOrder(card) : c))
    : [...w.cards, inSchemaOrder(card)],
});

/** id を番号順にすると、別々に足したカードの id が重なり、片方がもう片方を消してしまう */
export const newWorldCard = (unique: string, home?: string, campaign?: string): WorldCard => ({
  id: `card-${unique.slice(0, 8)}`,
  kind: 'place',
  name: '新しいカード',
  ...(home === undefined ? {} : { in: home }),
  text: '',
  tags: [],
  ...(campaign === undefined ? {} : { campaign }),
  seed: true,
});

/** 中にあったカードは、1つ外へ移す */
export const withoutCard = (w: World, id: string): World => ({
  cards: w.cards.flatMap((c) => {
    if (c.id === id) return [];
    return [c.in === id ? inSchemaOrder({ ...c, in: byId(w.cards, id)?.in }) : c];
  }),
  links: w.links.filter((l) => l.from !== id && l.to !== id),
});

export const withLink = (w: World, old: WorldLink, next: WorldLink | undefined): World => ({
  ...w,
  links: w.links.flatMap((l) => (l === old ? (next ?? []) : l)),
});

export const tagsFrom = (text: string): string[] => [
  ...new Set(text.split(/[\s、,・]+/).filter((t) => t !== '')),
];

function mergeCard(old: WorldCard, next: WorldCard, now: WorldCard): WorldCard {
  const pick = <K extends keyof WorldCard>(k: K): WorldCard[K] =>
    same(old[k], next[k]) ? now[k] : next[k];
  return inSchemaOrder({
    id: now.id,
    kind: pick('kind'),
    name: pick('name'),
    in: pick('in'),
    text: pick('text'),
    more: pick('more'),
    secret: pick('secret'),
    look: pick('look'),
    habit: pick('habit'),
    want: pick('want'),
    tags: pick('tags'),
    campaign: pick('campaign'),
    seed: pick('seed'),
  });
}

/** 直しているあいだに main でほかのカードが変わっていても、消さない */
export function rebase(before: World, after: World, now: World): World {
  const cards = now.cards.flatMap((c) => {
    const [old, next] = [byId(before.cards, c.id), byId(after.cards, c.id)];
    if (!old) return [next ?? c];
    if (!next) return [];
    return [mergeCard(old, next, c)];
  });
  const added = after.cards.filter((c) => !byId(before.cards, c.id) && !byId(now.cards, c.id));
  return {
    cards: [...cards, ...added],
    links: [
      ...now.links.filter((l) => !has(before.links, l) || has(after.links, l)),
      ...after.links.filter((l) => !has(before.links, l) && !has(now.links, l)),
    ],
  };
}

export interface WorldChanges {
  cards: string[];
  removed: string[];
  links: string[];
}

function linkLine(w: World, l: WorldLink): string {
  const [from, to] = [l.from, l.to].map((id) => byId(w.cards, id)?.name ?? id);
  return `${String(from)} ${l.mutual ? '―' : '→'} ${String(to)}：${l.text}`;
}

const onlyIn = (a: World, b: World): WorldLink[] => a.links.filter((l) => !has(b.links, l));

export function worldChangesOf(before: World, after: World): WorldChanges {
  return {
    cards: after.cards.flatMap((c) => {
      const old = byId(before.cards, c.id);
      return same(old, c) ? [] : [c.name.trim() || (old?.name ?? '名前の無いカード')];
    }),
    removed: before.cards.filter((c) => !byId(after.cards, c.id)).map((c) => c.name),
    links: [
      ...onlyIn(after, before).map((l) => linkLine(after, l)),
      ...onlyIn(before, after).map((l) => `（前）${linkLine(before, l)}`),
    ],
  };
}

export const isWorldChanged = (c: WorldChanges): boolean =>
  c.cards.length + c.removed.length + c.links.length > 0;

const headedList = (head: string, lines: string[]): string[] =>
  lines.length > 0 ? ['', head, ...lines.map((l) => `- ${l}`)] : [];

export function draftWorldPr(c: WorldChanges): { title: string; body: string } {
  return {
    title: '世界観カードを直す（アプリの「世界観」から）',
    body: [
      'アプリの「世界観」から作った PR（#225）。',
      ...headedList('足した・直したカード：', c.cards),
      ...headedList('消したカード：', c.removed),
      ...headedList('変わったつながり：', c.links),
    ].join('\n'),
  };
}
