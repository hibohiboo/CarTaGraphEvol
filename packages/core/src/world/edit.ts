import { setOptional } from '../scenario/write.ts';
import type { World, WorldCard, WorldLink } from './world.ts';

/** 世界の札を、図の画面から直すための小道具（#225）。どれも元の World は変えない */

/** 世界の札のファイル */
export const WORLD_FILE = 'data/world.json';

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const byId = (cards: WorldCard[], id: string) => cards.find((c) => c.id === id);

const has = (links: WorldLink[], l: WorldLink): boolean => links.some((x) => same(x, l));

/** 同じ id の札を差し替える。無ければ、最後に足す */
export const withCard = (w: World, card: WorldCard): World => ({
  ...w,
  cards: byId(w.cards, card.id)
    ? w.cards.map((c) => (c.id === card.id ? card : c))
    : [...w.cards, card],
});

/**
 * 新しい札。まだ決めていないので、種の印を付けておく。
 * unique は乱数から作る。番号順にすると、別々に足した札の id が重なり、片方がもう片方を消してしまう
 */
export const newWorldCard = (unique: string): WorldCard => ({
  id: `card-${unique.slice(0, 8)}`,
  kind: 'place',
  name: '新しい札',
  text: '',
  tags: [],
  seed: true,
});

/** 札を消す。その札へのつながりも、いっしょに消える */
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

/** old から next へ直した項目だけを、now の札に当てる */
function mergeCard(old: WorldCard, next: WorldCard, now: WorldCard): WorldCard {
  const pick = <K extends keyof WorldCard>(k: K): WorldCard[K] =>
    same(old[k], next[k]) ? now[k] : next[k];
  const card: WorldCard = {
    id: now.id,
    kind: pick('kind'),
    name: pick('name'),
    text: pick('text'),
    tags: pick('tags'),
  };
  return setOptional(card, 'seed', pick('seed'));
}

/**
 * before から after への直しを、いまの世界の札（now）に当て直す。
 * 直しているあいだに、ほかの札が変わっていても消さない。同じ札をどちらも直していたら、直した項目だけを after のほうにする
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

/** 世界の札に何をしたか。PR のボタンと、PR の題・本文に使う */
export interface WorldChanges {
  /** 足した札と、中身の変わった札の名前 */
  cards: string[];
  /** 消した札の名前 */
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
      return same(old, c) ? [] : [c.name.trim() || (old?.name ?? '名前の無い札')];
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
    title: '世界の札を直す（アプリの「世界」から）',
    body: [
      'アプリの「世界」から作った PR（#225）。',
      ...listOf('足した・直した札：', c.cards),
      ...listOf('消した札：', c.removed),
      ...listOf('変わったつながり：', c.links),
    ].join('\n'),
  };
}
