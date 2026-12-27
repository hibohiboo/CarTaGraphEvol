import type { World, WorldCard, WorldLink } from './world.ts';

/** 世界観カードを、図の画面から直すための小道具（#225）。どれも元の World は変えない */

/** 世界観カードのファイル */
export const WORLD_FILE = 'data/world.json';

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const byId = (cards: WorldCard[], id: string) => cards.find((c) => c.id === id);

const has = (links: WorldLink[], l: WorldLink): boolean => links.some((x) => same(x, l));

/** 項目を、いつも同じ順（schema の順）に並べ、書いていない項目は消す。順が違うだけで「直した」と数えないようにする（#239） */
const tidy = ({ id, kind, name, text, want, tags, seed }: WorldCard): WorldCard => ({
  id,
  kind,
  name,
  text,
  ...(want?.trim() ? { want } : {}),
  tags,
  ...(seed ? { seed } : {}),
});

/** 同じ id のカードを差し替える。無ければ、最後に足す */
export const withCard = (w: World, card: WorldCard): World => ({
  ...w,
  cards: byId(w.cards, card.id)
    ? w.cards.map((c) => (c.id === card.id ? tidy(card) : c))
    : [...w.cards, tidy(card)],
});

/**
 * 新しいカード。まだ決めていないので、未定の印を付けておく。
 * unique は乱数から作る。番号順にすると、別々に足したカードの id が重なり、片方がもう片方を消してしまう
 */
export const newWorldCard = (unique: string): WorldCard => ({
  id: `card-${unique.slice(0, 8)}`,
  kind: 'place',
  name: '新しいカード',
  text: '',
  tags: [],
  seed: true,
});

/** カードを消す。そのカードへのつながりも、いっしょに消える */
export const withoutCard = (w: World, id: string): World => ({
  cards: w.cards.filter((c) => c.id !== id),
  links: w.links.filter((l) => l.from !== id && l.to !== id),
});

/** つながりを差し替える。next が無ければ消す */
export const withLink = (w: World, old: WorldLink, next: WorldLink | undefined): World => ({
  ...w,
  links: w.links.flatMap((l) => (l === old ? (next ?? []) : l)),
});

/** 書いた文を、タグの並びにする。読点・空白・「・」で区切り、重ねない */
export const tagsFrom = (text: string): string[] => [
  ...new Set(text.split(/[\s、,・]+/).filter((t) => t !== '')),
];

/** old から next へ直した項目だけを、now のカードに当てる */
function mergeCard(old: WorldCard, next: WorldCard, now: WorldCard): WorldCard {
  const pick = <K extends keyof WorldCard>(k: K): WorldCard[K] =>
    same(old[k], next[k]) ? now[k] : next[k];
  return tidy({
    id: now.id,
    kind: pick('kind'),
    name: pick('name'),
    text: pick('text'),
    want: pick('want'),
    tags: pick('tags'),
    seed: pick('seed'),
  });
}

/**
 * before から after への直しを、いまの世界観カード（now）に当て直す。
 * 直しているあいだに、ほかのカードが変わっていても消さない。同じカードをどちらも直していたら、直した項目だけを after のほうにする
 */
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

/** 世界観カードに何をしたか。PR のボタンと、PR の題・本文に使う */
export interface WorldChanges {
  /** 足したカードと、中身の変わったカード名 */
  cards: string[];
  /** 消したカード名 */
  removed: string[];
  /** 足した・直した・消したつながり */
  links: string[];
}

/** つながりを1行の文にする */
function lineOf(w: World, l: WorldLink): string {
  const [from, to] = [l.from, l.to].map((id) => byId(w.cards, id)?.name ?? id);
  return `${String(from)} ${l.mutual ? '―' : '→'} ${String(to)}：${l.text}`;
}

/** a にだけあるつながり */
const onlyIn = (a: World, b: World): WorldLink[] => a.links.filter((l) => !has(b.links, l));

export function worldChangesOf(before: World, after: World): WorldChanges {
  return {
    cards: after.cards.flatMap((c) => {
      const old = byId(before.cards, c.id);
      return same(old, c) ? [] : [c.name.trim() || (old?.name ?? '名前の無いカード')];
    }),
    removed: before.cards.filter((c) => !byId(after.cards, c.id)).map((c) => c.name),
    links: [
      ...onlyIn(after, before).map((l) => lineOf(after, l)),
      ...onlyIn(before, after).map((l) => `（前）${lineOf(before, l)}`),
    ],
  };
}

export const isWorldChanged = (c: WorldChanges): boolean =>
  c.cards.length + c.removed.length + c.links.length > 0;

/** 見出しつきの並び。無ければ何も書かない */
const listOf = (head: string, lines: string[]): string[] =>
  lines.length > 0 ? ['', head, ...lines.map((l) => `- ${l}`)] : [];

/** PR の題と本文 */
export function draftWorldPr(c: WorldChanges): { title: string; body: string } {
  return {
    title: '世界観カードを直す（アプリの「世界観」から）',
    body: [
      'アプリの「世界観」から作った PR（#225）。',
      ...listOf('足した・直したカード：', c.cards),
      ...listOf('消したカード：', c.removed),
      ...listOf('変わったつながり：', c.links),
    ].join('\n'),
  };
}
