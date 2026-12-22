import { useEffect, useState } from 'react';

/** 酒場のページ（#183）：トップ・宿帳（冒険者とパーティー）・掲示板（シナリオの貼り紙） */
export type InnPage = 'top' | 'ledger' | 'board';

/** ページの URL。スマホの「戻る」でトップへ戻れるように、#/ の後ろで分ける */
export const INN_HASH: Record<InnPage, string> = {
  top: '#/',
  ledger: '#/ledger',
  board: '#/board',
};

const pageOf = (hash: string): InnPage => {
  if (hash === INN_HASH.ledger) return 'ledger';
  return hash === INN_HASH.board ? 'board' : 'top';
};

/** いまの酒場のページ。URL が変わると追いかける */
export function useInnPage(): InnPage {
  const [page, setPage] = useState(() => pageOf(location.hash));
  useEffect(() => {
    const on = () => {
      setPage(pageOf(location.hash));
    };
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('hashchange', on);
    };
  }, []);
  return page;
}

/** 酒場のページへ移る */
export const goInn = (page: InnPage): void => {
  location.hash = INN_HASH[page];
};
