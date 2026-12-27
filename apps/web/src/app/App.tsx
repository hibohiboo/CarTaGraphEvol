import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Proposals } from '../features/proposals/Proposals.tsx';
import { Rules } from '../features/rules/Rules.tsx';
import { Settings } from '../features/settings/Settings.tsx';
import { World } from '../features/world/World.tsx';
import { Write } from '../features/write/Write.tsx';
import { Adventure } from './Adventure.tsx';
import { Catalog } from './catalog/Catalog.tsx';
import { book, scenarios, world } from './data.ts';
import { gmMode, subscribeModes } from '../lib/mode-store.ts';
import './app.css';

/** label の無い画面は、下のナビに出さない（URL で開く）。gm の画面は、GM モードのときだけ出す（#168） */
const routes: Record<string, { label?: string; gm?: boolean; page: () => ReactNode }> = {
  '#/': { label: '遊ぶ', page: () => <Adventure /> },
  '#/proposals': { label: '提案', page: () => <Proposals /> },
  '#/write': {
    label: 'シナリオ編集',
    gm: true,
    page: () => <Write book={book} world={world} scenarios={scenarios} />,
  },
  '#/world': {
    label: '世界観',
    gm: true,
    page: () => <World world={world} scenarios={scenarios} />,
  },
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
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const open = (h: string) => (routes[h]?.gm && !gm ? '#/' : h);
  const hash = open(useHashRoute());
  return (
    <>
      <main key={hash}>{routes[hash]?.page()}</main>
      <nav className="tabbar">
        {Object.entries(routes).map(([h, r]) =>
          r.label && open(h) === h ? (
            <a key={h} href={h} aria-current={h === hash ? 'page' : undefined}>
              {r.label}
            </a>
          ) : null,
        )}
      </nav>
    </>
  );
}
