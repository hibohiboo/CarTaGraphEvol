import { jobOf } from '../card/character.ts';
import type { Character, CharacterBook } from '../card/types.ts';
import type { Equip } from '@cartagraph/schema/game/equip.ts';

/** タグ「装備中」の付いたカードを装備していて、ほかは袋に入っている（#111） */

export type { Equip } from '@cartagraph/schema/game/equip.ts';

export const SLOT_CAPACITY = { 手: 2, 頭: 1, 体: 1 } as const;
type Slot = keyof typeof SLOT_CAPACITY;

export const PART_TAGS: Readonly<Record<string, { slot: Slot; uses: number } | undefined>> = {
  片手: { slot: '手', uses: 1 },
  両手: { slot: '手', uses: 2 },
  頭: { slot: '頭', uses: 1 },
  体: { slot: '体', uses: 1 },
};

export const EQUIPPED = '装備中';

/** 仮の値 */
export const EQUIP_COUNT = 2;

export const isEquipped = (g: Equip): boolean => g.tags.includes(EQUIPPED);

export const partOf = (g: Equip): { slot: Slot; uses: number } | undefined =>
  g.tags.map((t) => PART_TAGS[t]).find((p) => p !== undefined);

export function canEquip(gear: Equip[], g: Equip): boolean {
  const part = partOf(g);
  if (!part || isEquipped(g)) return false;
  const used = gear
    .filter(isEquipped)
    .map(partOf)
    .reduce((n, p) => n + (p?.slot === part.slot ? p.uses : 0), 0);
  return used + part.uses <= SLOT_CAPACITY[part.slot];
}

export function toggle(gear: Equip[], id: string, on: boolean): Equip[] | undefined {
  const g = gear.find((x) => x.id === id);
  if (!g || (on ? !canEquip(gear, g) : !isEquipped(g))) return undefined;
  const tags = on ? [...g.tags, EQUIPPED] : g.tags.filter((t) => t !== EQUIPPED);
  return gear.map((x) => (x.id === id ? { ...x, tags } : x));
}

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

const signed = (n: number) => (n >= 0 ? `＋${String(n)}` : `−${String(-n)}`);

export function bonusText(g: Equip): string {
  const parts: [string, number | undefined][] = [
    ['HP', g.hp],
    ['MP', g.mp],
    ['守り', g.guard],
    ['力', g.power],
    ['速さ', g.speed],
  ];
  return parts.flatMap(([k, n]) => (n ? [`${k}${signed(n)}`] : [])).join('・');
}

export function startingGear(book: CharacterBook, ch: Character): Equip[] {
  const ids = jobOf(book, ch).equips ?? [];
  return ids.reduce<Equip[]>((gear, id) => {
    const g = book.equips?.[id];
    if (!g) throw new Error(`装備 "${id}" がありません`);
    const bag = [...gear, g];
    return toggle(bag, id, true) ?? bag;
  }, []);
}

export function partTagProblems(g: Equip, where: string): string[] {
  const parts = g.tags.filter((t) => PART_TAGS[t]);
  const unknown = g.tags.filter((t) => !PART_TAGS[t]);
  return [
    ...(parts.length === 1
      ? []
      : [`${where}の装備「${g.name}」に、部位のタグがちょうど1つありません`]),
    ...unknown.map((t) => `${where}の装備「${g.name}」に、知らないタグ "${t}" があります`),
  ];
}
