import { BATTLE_HASH } from '@cartagraph/core/scenario/try/battle-only.ts';
import { tryableIn, tryHash } from '@cartagraph/core/scenario/facts.ts';
import { worldCampaigns } from '@cartagraph/core/world/campaign.ts';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Proposals } from '../features/proposals/Proposals.tsx';
import { Rules } from '../features/rules/Rules.tsx';
import { Settings } from '../features/settings/Settings.tsx';
import { World } from '../features/world/World.tsx';
import { Write } from '../features/write/Write.tsx';
import { Adventure } from './adventure/Adventure.tsx';
import { Catalog } from './catalog/Catalog.tsx';
import { TalkFaces } from '../components/talk/faces.ts';
import { book, campaigns, scenarios, world } from './data.ts';
import { talkFaces } from './talk-faces.ts';
import { BattleTry } from './BattleTry.tsx';
import { Try } from './Try.tsx';
import { gmMode, subscribeModes } from '../lib/mode-store.ts';
import './app.css';

const stories = tryableIn(scenarios);

/** label の無い画面は、URL でだけ開く。gm の画面は、GM モードのときだけナビに出す */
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
    page: () => <World world={world} scenarios={scenarios} campaigns={worldCampaigns(campaigns)} />,
  },
  '#/rules': { label: 'ルール', page: () => <Rules book={book} stories={stories} /> },
  '#/settings': { label: '設定', page: () => <Settings /> },
  [BATTLE_HASH]: { page: () => <BattleTry /> },
  '#/catalog': { page: () => <Catalog /> },
  ...Object.fromEntries(stories.map((s) => [tryHash(s.id), { page: () => <Try scenario={s} /> }])),
};

const current = () => (location.hash in routes ? location.hash : '#/');

/** ルーターは入れず、画面は URL の #/ だけで切り替える */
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
      <TalkFaces value={talkFaces}>
        <main key={hash}>{routes[hash]?.page()}</main>
      </TalkFaces>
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
