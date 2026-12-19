import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Home } from '../features/home/Home.tsx';
import { Play } from '../features/play/Play.tsx';
import {
  addTo,
  currentOf,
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
  const [playing, setPlaying] = useState<Scenario>();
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
        party={partyOf(roster)}
        scenario={playing}
        onBack={() => {
          setPlaying(undefined);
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
        setPlaying(s);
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
