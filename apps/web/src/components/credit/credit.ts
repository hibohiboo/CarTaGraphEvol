/** 借りた絵に差し替えたら、作者・利用規約・配布ページを書く */
export interface Credit {
  name: string;
  author: string;
  /** 例：CC BY 3.0 */
  license: string;
  licenseUrl?: string;
  /** 配布ページ */
  source?: string;
}

export interface Art {
  label: string;
  icon: string;
  credit: Credit;
}

/** このゲームのために描いた絵 */
export const own = (name: string): Credit => ({
  name,
  author: '自作',
  license: 'このゲームのために描いたもの',
});
