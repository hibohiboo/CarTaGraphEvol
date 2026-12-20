import { useEffect, useState, type ReactNode } from 'react';
import { Proposals } from '../features/proposals/Proposals.tsx';
import { Rules } from '../features/rules/Rules.tsx';
import { Settings } from '../features/settings/Settings.tsx';
import { Write } from '../features/write/Write.tsx';
import { Adventure } from './Adventure.tsx';
import { Catalog } from './catalog/Catalog.tsx';
import { book, scenarios } from './data.ts';
import './app.css';

/** label の無い画面は、下のナビに出さない（URL で開く） */
const routes: Record<string, { label?: string; page: () => ReactNode }> = {
  '#/': { label: '遊ぶ', page: () => <Adventure /> },
  '#/proposals': { label: '提案', page: () => <Proposals /> },
  '#/write': { label: '書く', page: () => <Write book={book} scenarios={scenarios} /> },
  '#/rules': { label: 'ルール', page: () => <Rules book={book} /> },
  '#/settings': { label: '設定', page: () => <Settings /> },
  '#/catalog': { page: () => <Catalog /> },
};

const current = () => (location.hash in routes ? location.hash : '#/');

/** 画面の切り替えは URL の #/ だけで持つ（ルーターは入れない） */
function useHashRoute(): string {
  const [hash, setHash] = useState(current);
  useEffect(() => {
    const on = () => {
      setHash(current());
    };
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('hashchange', on);
    };
  }, []);
  return hash;
}

export function App() {
  const hash = useHashRoute();
  return (
    <>
      <main key={hash}>{routes[hash]?.page()}</main>
      <nav className="tabbar">
        {Object.entries(routes).map(([h, r]) =>
          r.label ? (
            <a key={h} href={h} aria-current={h === hash ? 'page' : undefined}>
              {r.label}
            </a>
          ) : null,
        )}
      </nav>
    </>
  );
}
