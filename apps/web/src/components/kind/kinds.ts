import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import chores from './icons/chores.svg';
import escort from './icons/escort.svg';
import exam from './icons/exam.svg';
import explore from './icons/explore.svg';
import hunt from './icons/hunt.svg';
import investigate from './icons/investigate.svg';

/**
 * 素材の出どころ（#185）。借りた絵に差し替えたら、作者・利用規約・配布ページを書く。
 * 貼り紙の「利用素材」に出る
 */
export interface Credit {
  /** 素材の名前 */
  name: string;
  author: string;
  /** 利用規約の名前（例：CC BY 3.0） */
  license: string;
  /** 利用規約のページ */
  licenseUrl?: string;
  /** 配布ページ */
  source?: string;
}

/** このゲームのために描いた絵 */
const own = (name: string): Credit => ({
  name,
  author: '自作',
  license: 'このゲームのために描いたもの',
});

/**
 * 依頼の種別ごとの名前とアイコン（#185）。アイコンは黒い絵に白い線の SVG で、地は透けている。1種1ファイル（icons/）。
 * 紙に刷った印に見えるように、四角い地は付けない。ダークモードの札の上では、白黒を反転して出す（card.css）。
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す
 */
export const KINDS: Record<ScenarioKind, { label: string; icon: string; credit: Credit }> = {
  exam: { label: '試験', icon: exam, credit: own('巻物') },
  hunt: { label: '討伐', icon: hunt, credit: own('剣') },
  explore: { label: '探索', icon: explore, credit: own('松明') },
  escort: { label: '護衛', icon: escort, credit: own('盾') },
  investigate: { label: '調査', icon: investigate, credit: own('虫めがね') },
  chores: { label: '雑用', icon: chores, credit: own('ほうき') },
};

const isKind = (k: string): k is ScenarioKind => k in KINDS;

/** 種別の並び（KINDS に書いた順） */
export const KIND_IDS: ScenarioKind[] = Object.keys(KINDS).filter(isKind);

/** 札の上の段に出す、種別と最初の雰囲気（#187）：「討伐×共闘」。雰囲気が無ければ「討伐」 */
export const kindWithMood = (s: { kind: ScenarioKind; moods?: string[] | undefined }): string =>
  [KINDS[s.kind].label, ...(s.moods ?? []).slice(0, 1)].join('×');
