import { useEffect, useState } from 'react';

export type InnPage = 'door' | 'top' | 'ledger' | 'board' | 'license' | 'join' | 'gone';

/** スマホの「戻る」で前のページへ戻れるように、#/ の後ろで分ける */
const HASH: Record<Exclude<InnPage, 'door'>, string> = {
  top: '#/inn',
  ledger: '#/ledger',
  board: '#/board',
  license: '#/license',
  join: '#/join',
  gone: '#/gone',
};

const pageOf = (hash: string): InnPage =>
  (['top', 'ledger', 'board', 'license', 'join', 'gone'] as const).find((p) => HASH[p] === hash) ??
  'door';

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
