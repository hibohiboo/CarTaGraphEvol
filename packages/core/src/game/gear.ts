import { jobOf } from '../card/character.ts';
import type { Character, CharacterBook } from '../card/types.ts';
import type { Equip } from '@cartagraph/schema/game/equip.ts';

/**
 * 装備（#111）。持っている装備のカードのうち、タグ「装備中」の付いたものを装備している。ほかは袋に入っている。
 * 部位のタグで、いっしょに付けられるかが決まる。部位は手・頭・体で、手は2つぶん。
 * 「片手」は手を1つ、「両手」は2つ使うので、両手のカードを付けると片手のカードは付けられない。
 */

export type { Equip } from '@cartagraph/schema/game/equip.ts';

/** 部位と、いくつぶんあるか */
export const SLOTS = { 手: 2, 頭: 1, 体: 1 } as const;
type Slot = keyof typeof SLOTS;

/** 部位のタグ：どの部位を、いくつぶん使うか */
export const PARTS: Readonly<Record<string, { slot: Slot; uses: number } | undefined>> = {
  片手: { slot: '手', uses: 1 },
  両手: { slot: '手', uses: 2 },
  頭: { slot: '頭', uses: 1 },
  体: { slot: '体', uses: 1 },
};

/** 装備しているしるしのタグ */
export const EQUIPPED = '装備中';

/** 戦闘で装備を付け外しするのに払うカウント（仮） */
export const EQUIP_COUNT = 2;

export const isEquipped = (g: Equip): boolean => g.tags.includes(EQUIPPED);

/** カードの部位（部位のタグの最初の1つから） */
export const partOf = (g: Equip): { slot: Slot; uses: number } | undefined =>
  g.tags.map((t) => PARTS[t]).find((p) => p !== undefined);

/** そのカードを、いま付けられるか：袋に入っていて、部位が空いている */
export function canEquip(gear: Equip[], g: Equip): boolean {
  const part = partOf(g);
  if (!part || isEquipped(g)) return false;
  const used = gear
    .filter(isEquipped)
    .map(partOf)
    .reduce((n, p) => n + (p?.slot === part.slot ? p.uses : 0), 0);
  return used + part.uses <= SLOTS[part.slot];
}

/** 付ける（on）か、外して袋へ入れる（off）。できなければ undefined */
export function toggle(gear: Equip[], id: string, on: boolean): Equip[] | undefined {
  const g = gear.find((x) => x.id === id);
  if (!g || (on ? !canEquip(gear, g) : !isEquipped(g))) return undefined;
  const tags = on ? [...g.tags, EQUIPPED] : g.tags.filter((t) => t !== EQUIPPED);
  return gear.map((x) => (x.id === id ? { ...x, tags } : x));
}

/** 装備で変わる値の合計 */
export interface Bonus {
  hp: number;
  mp: number;
  guard: number;
  power: number;
  speed: number;
}

export function bonusOf(gear: Equip[]): Bonus {
  const sum = (k: keyof Bonus) => gear.filter(isEquipped).reduce((n, g) => n + (g[k] ?? 0), 0);
  return {
    hp: sum('hp'),
    mp: sum('mp'),
    guard: sum('guard'),
    power: sum('power'),
    speed: sum('speed'),
  };
}

/** 装備の値の書き添え：「HP＋1・守り1」など */
const sign = (n: number) => (n >= 0 ? `＋${String(n)}` : `−${String(-n)}`);

export function bonusText(g: Equip): string {
  const parts: [string, number | undefined][] = [
    ['HP', g.hp],
    ['MP', g.mp],
    ['守り', g.guard],
    ['力', g.power],
    ['速さ', g.speed],
  ];
  return parts.flatMap(([k, n]) => (n ? [`${k}${sign(n)}`] : [])).join('・');
}

/** 職業の初期装備（#111）。書いた順に、部位が空いていれば付け、空いていなければ袋に入れる */
export function startingGear(book: CharacterBook, ch: Character): Equip[] {
  const ids = jobOf(book, ch).equips ?? [];
  return ids.reduce<Equip[]>((gear, id) => {
    const g = book.equips?.[id];
    if (!g) throw new Error(`装備 "${id}" がありません`);
    const bag = [...gear, g];
    return toggle(bag, id, true) ?? bag;
  }, []);
}

/** 装備のカードのタグの問題（#111）：部位のタグがちょうど1つで、知らないタグが無いか。where はどこのカードか */
export function partProblems(g: Equip, where: string): string[] {
  const parts = g.tags.filter((t) => PARTS[t]);
  const unknown = g.tags.filter((t) => !PARTS[t]);
  return [
    ...(parts.length === 1
      ? []
      : [`${where}の装備「${g.name}」に、部位のタグがちょうど1つありません`]),
    ...unknown.map((t) => `${where}の装備「${g.name}」に、知らないタグ "${t}" があります`),
  ];
}
