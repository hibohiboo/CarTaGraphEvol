import type { Card, Character } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { Keeping } from '@cartagraph/core/card/keepsakes.ts';
import type { Memory, TrailScene } from '@cartagraph/schema/game/memory.ts';

export interface Ending {
  /** 同じ回の記憶は、カードを選んだあとに書き直す */
  run: string;
  scenario: string;
  beat: string;
  title: string;
  end: string;
  trail: TrailScene[];
  members: Character[];
  deadIds: string[];
  offers: Offer[];
  keepings: Keeping[];
  /** 決めた人の分だけ入っている。人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
}

/** まだ決めていないカード（#220）も、この id で結び付ける */
export const memoryId = (run: string, who: string): string => `${run}:${who}`;

export const leftOf = (found: Card[], kept: Card[]): Card[] =>
  found.filter((c) => !kept.some((k) => k.id === c.id));

/** 加えるかをまだ決めていなければ、どちらも空にする（#220） */
export const memoriesOf = (e: Ending, at: string): Memory[] =>
  e.members.flatMap(({ id }, by) => {
    if (!id) return [];
    const kept = e.kept[by];
    const found = e.offers.find((o) => o.by === by)?.cards ?? [];
    const picked = { kept: kept ?? [], left: kept ? leftOf(found, kept) : [] };
    const { title, end, trail } = e;
    return [{ id: memoryId(e.run, id), who: id, at, title, end, trail, ...picked }];
  });

export const newestFirst = (list: Memory[]): Memory[] =>
  list.toSorted((a, b) => b.at.localeCompare(a.at));

/** バイト。どちらも、ブラウザが答える概算 */
export interface StorageUse {
  usage: number;
  quota: number;
}

/** 人間の注文で決めた割合 */
const NEARLY_FULL_SHARE = 0.7;

export const isNearFull = (u: StorageUse | undefined): boolean =>
  u !== undefined && u.usage >= u.quota * NEARLY_FULL_SHARE;

export const NEARLY_FULL_NOTE = '記憶を残せる場所が、少なくなってきた。';
export const NEAR_NOTE = `${NEARLY_FULL_NOTE}冒険者証の「冒険の記憶」で、要らない記憶を消せる。`;

const UNITS = [
  { size: 1e9, name: 'GB' },
  { size: 1e6, name: 'MB' },
];

export function sizeText(bytes: number): string {
  const unit = UNITS.find((u) => bytes >= u.size);
  return unit ? `${(bytes / unit.size).toFixed(1)}${unit.name}` : '1MB未満';
}

export function shareText({ usage, quota }: StorageUse): string {
  const share = Math.floor((usage / quota) * 100);
  return share >= 1 ? `${String(share)}%` : '1%未満';
}
