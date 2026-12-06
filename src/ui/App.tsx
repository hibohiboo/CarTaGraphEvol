import { useEffect, useState, type ReactNode } from 'react';
import { Adventure } from './Adventure.tsx';
import { Proposals } from './Proposals.tsx';
import { Rules } from './Rules.tsx';
import { Settings } from './Settings.tsx';

const routes: Record<string, { label: string; page: () => ReactNode }> = {
  '#/': { label: '遊ぶ', page: () => <Adventure /> },
  '#/proposals': { label: '提案', page: () => <Proposals /> },
  '#/rules': { label: 'ルール', page: () => <Rules /> },
  '#/settings': { label: '設定', page: () => <Settings /> },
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
      <nav>
        {Object.entries(routes).map(([h, r]) => (
          <a key={h} href={h} aria-current={h === hash ? 'page' : undefined}>
            {r.label}
          </a>
        ))}
      </nav>
    </>
  );
}
