import type { Card, Character } from '@cartagraph/core/card/types.ts';
import type { Offer } from '@cartagraph/core/card/features.ts';
import type { Keeping } from '@cartagraph/core/card/keepsakes.ts';
import type { Memory, TrailScene } from '@cartagraph/schema/game/memory.ts';

/** 結末に着いた冒険（#205） */
export interface Ending {
  /** 遊んだ回の番号。同じ回の記憶は、カードを選んだあとに書き直す */
  run: string;
  /** シナリオと、着いたシーンの id（#211） */
  scenario: string;
  beat: string;
  title: string;
  end: string;
  trail: TrailScene[];
  members: Character[];
  /** 亡くなった人（#209）の番号 */
  dead: string[];
  offers: Offer[];
  /** 見つけた思い出のカード（#222） */
  keepings: Keeping[];
  /** 決めた人が、冒険者デッキに加えたカード。人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
}

/** その回の、その冒険者の記憶の id。まだ決めていないカード（#220）も、これで結び付ける */
export const memoryId = (run: string, who: string): string => `${run}:${who}`;

/** 見つけたカードのうち、加えなかったカード */
export const leftOf = (found: Card[], kept: Card[]): Card[] =>
  found.filter((c) => !kept.some((k) => k.id === c.id));

/** 行った全員の記憶を作る。カードは、その人が見つけたものだけを、加えたものと加えなかったものに分ける。まだ決めていなければ、どちらも空（#220） */
export const memoriesOf = (e: Ending, at: string): Memory[] =>
  e.members.flatMap(({ id }, by) => {
    if (!id) return [];
    const kept = e.kept[by];
    const found = e.offers.find((o) => o.by === by)?.cards ?? [];
    const picked = { kept: kept ?? [], left: kept ? leftOf(found, kept) : [] };
    const { title, end, trail } = e;
    return [{ id: memoryId(e.run, id), who: id, at, title, end, trail, ...picked }];
  });

/** 新しい冒険から順に */
export const newestFirst = (list: Memory[]): Memory[] =>
  list.toSorted((a, b) => b.at.localeCompare(a.at));

/** 使っている量と、保存できる量（バイト）。どちらもブラウザが答える概算 */
export interface StorageUse {
  usage: number;
  quota: number;
}

/** 残りが少ないと知らせる割合（人間の注文） */
const NEAR_SHARE = 0.7;

export const isNearFull = (u: StorageUse | undefined): boolean =>
  u !== undefined && u.usage >= u.quota * NEAR_SHARE;

/** 残りが少ないときの知らせ。冒険の記憶に出す。結末では、消せる場所も添える */
export const NEAR = '記憶を残せる場所が、少なくなってきた。';
export const NEAR_NOTE = `${NEAR}冒険者証の「冒険の記憶」で、要らない記憶を消せる。`;

const UNITS = [
  { size: 1e9, name: 'GB' },
  { size: 1e6, name: 'MB' },
];

/** 量を読みやすく：「10.7GB」「1.2MB」。1MB に届かなければ「1MB未満」 */
export function sizeText(bytes: number): string {
  const unit = UNITS.find((u) => bytes >= u.size);
  return unit ? `${(bytes / unit.size).toFixed(1)}${unit.name}` : '1MB未満';
}

/** 使っている割合。1% に届かなければ「1%未満」 */
export function shareText({ usage, quota }: StorageUse): string {
  const share = Math.floor((usage / quota) * 100);
  return share >= 1 ? `${String(share)}%` : '1%未満';
}
