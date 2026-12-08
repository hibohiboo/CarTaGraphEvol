import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Home } from '../features/home/Home.tsx';
import { Play } from '../features/play/Play.tsx';
import { clearCharacter, loadCharacter, saveCharacter } from '../lib/character-store.ts';
import { book, coming, scenarios } from './data.ts';

/**
 * 「遊ぶ」：キャラクターを作る・冒険者証・シナリオを遊ぶ、の3つの機能をつなぐ。
 * 機能どうしは互いを知らないので、ここ（app）で組み合わせる。
 * キャラクターがいなければ作る。いれば冒険者証からシナリオを選ぶ。
 */
export function Adventure() {
  const [character, setCharacter] = useState(() => loadCharacter(book));
  const [playing, setPlaying] = useState<Scenario>();

  if (!character) {
    return (
      <Create
        book={book}
        onDone={(made) => {
          saveCharacter(made);
          setCharacter(made);
        }}
      />
    );
  }
  if (playing) {
    return (
      <Play
        book={book}
        character={character}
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
      character={character}
      scenarios={scenarios}
      coming={coming}
      onPlay={(s) => {
        setPlaying(s);
        window.scrollTo(0, 0);
      }}
      onRemake={() => {
        if (window.confirm(`${character.name}の冒険者証を破いて、作り直しますか？`)) {
          clearCharacter();
          setCharacter(undefined);
        }
      }}
    />
  );
}
