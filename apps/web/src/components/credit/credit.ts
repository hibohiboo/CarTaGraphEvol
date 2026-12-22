/**
 * 素材の出どころ（#185）。借りた絵に差し替えたら、作者・利用規約・配布ページを書く。
 * 「利用素材」（Credits）に出る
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

/** 絵と、その出どころ */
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
