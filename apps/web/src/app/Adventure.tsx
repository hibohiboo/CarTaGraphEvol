import { useState } from 'react';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Home } from '../features/home/Home.tsx';
import { Play } from '../features/play/Play.tsx';
import {
  addTo,
  currentOf,
  joinRoster,
  partyOf,
  removeCurrent,
  toggleMember,
  type Roster,
} from '../lib/roster.ts';
import { loadRoster, saveRoster } from '../lib/roster-store.ts';
import { book, coming, scenarios } from './data.ts';

/**
 * 「遊ぶ」：キャラクターを作る・冒険者証・シナリオを遊ぶ、の3つの機能をつなぐ。
 * 機能どうしは互いを知らないので、ここ（app）で組み合わせる。
 * 冒険者は名簿で何人も持て（#132）、4人までのパーティーを組める（#147）。シナリオはパーティーで遊ぶ。名簿が空か、新しく登録するときは作る。いれば冒険者の酒場で冒険者とシナリオを選ぶ。
 */
export function Adventure() {
  const [roster, setRoster] = useState(() => loadRoster(book));
  const [adding, setAdding] = useState(false);
  // 遊んでいるシナリオと、始めたときのパーティー（#147）。仲間が名簿に加わっても、遊んでいるあいだは替えない
  const [playing, setPlaying] = useState<{ scenario: Scenario; party: Character[] }>();
  const character = currentOf(roster);
  const keep = (r: Roster) => {
    saveRoster(r);
    setRoster(r);
  };

  if (!character || adding) {
    return (
      <Create
        book={book}
        deal={Boolean(character)}
        onDone={(made) => {
          keep(addTo(roster, made));
          setAdding(false);
        }}
        onCancel={
          character
            ? () => {
                setAdding(false);
              }
            : undefined
        }
      />
    );
  }
  if (playing) {
    return (
      <Play
        book={book}
        party={playing.party}
        scenario={playing.scenario}
        onBack={() => {
          setPlaying(undefined);
        }}
        onJoin={(joined) => {
          const next = joinRoster(roster, joined);
          if (next !== roster) keep(next);
        }}
      />
    );
  }
  return (
    <Home
      book={book}
      roster={roster}
      scenarios={scenarios}
      coming={coming}
      onPlay={(s) => {
        setPlaying({ scenario: s, party: partyOf(roster) });
        window.scrollTo(0, 0);
      }}
      onToggle={(i) => {
        keep(toggleMember(roster, i));
      }}
      onAdd={() => {
        setAdding(true);
      }}
      onRemove={() => {
        if (
          window.confirm(`${character.name}を名簿から外しますか？ 冒険者証は破いて無くなります。`)
        ) {
          keep(removeCurrent(roster));
        }
      }}
    />
  );
}
