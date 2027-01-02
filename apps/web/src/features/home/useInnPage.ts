import { useEffect, useState } from 'react';

/** 前の依頼を試すための酒場。GM モードのときだけ入れる（#265） */
type TavernPage = 'top' | 'ledger' | 'board' | 'license' | 'join' | 'gone';
export type GuildPage = 'guild' | 'guild-license' | 'guild-join';
export type CityPage = 'city' | 'city-license' | 'city-level';
export type InnPage = 'door' | TavernPage | GuildPage | CityPage;

/** スマホの「戻る」で前のページへ戻れるように、#/ の後ろで分ける */
const HASH: Record<Exclude<InnPage, 'door'>, string> = {
  guild: '#/barn',
  'guild-license': '#/barn/license',
  'guild-join': '#/barn/join',
  city: '#/bell',
  'city-license': '#/bell/license',
  'city-level': '#/bell/level',
  top: '#/inn',
  ledger: '#/ledger',
  board: '#/board',
  license: '#/license',
  join: '#/join',
  gone: '#/gone',
};

const GUILD_PAGES = ['guild', 'guild-license', 'guild-join'] as const;
const CITY_PAGES = ['city', 'city-license', 'city-level'] as const;
const TAVERN_PAGES = ['top', 'ledger', 'board', 'license', 'join', 'gone'] as const;

const pageOf = (hash: string): InnPage =>
  [...GUILD_PAGES, ...CITY_PAGES, ...TAVERN_PAGES].find((p) => HASH[p] === hash) ?? 'door';

export const isGuildPage = (page: InnPage): page is GuildPage =>
  GUILD_PAGES.some((p) => p === page);

export const isCityPage = (page: InnPage): page is CityPage => CITY_PAGES.some((p) => p === page);

/** 酒場の URL を開いても、GM モードでなければ納屋裏を出す */
export const pageFor = (page: InnPage, gm: boolean): InnPage =>
  gm || page === 'door' || isGuildPage(page) || isCityPage(page) ? page : 'guild';

export function useInnPage(): InnPage {
  const [page, setPage] = useState(() => pageOf(location.hash));
  useEffect(() => {
    const on = () => {
      setPage(pageOf(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('hashchange', on);
    };
  }, []);
  return page;
}

const hashOf = (page: InnPage): string => (page === 'door' ? '#/' : HASH[page]);

/** どこから来たかを履歴に残し、leaveTo で使う */
export const goInn = (page: InnPage): void => {
  const from = pageOf(location.hash);
  location.hash = hashOf(page);
  history.replaceState({ from }, '');
};

/**
 * 同じページが履歴に2つ並ぶと、スマホの「戻る」を押しても何も起きないように見える。
 * そこで、そのページから来たのなら「戻る」と同じにする
 */
export const leaveTo = (page: InnPage): void => {
  const state: unknown = history.state;
  if (typeof state === 'object' && state && 'from' in state && state.from === page) history.back();
  else location.replace(hashOf(page));
  window.scrollTo(0, 0);
};
