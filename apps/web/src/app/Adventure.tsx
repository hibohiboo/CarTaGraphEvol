import { useState } from 'react';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Home } from '../features/home/Home.tsx';
import { Play } from '../features/play/Play.tsx';
import {
  adoptAt,
  addTo,
  currentOf,
  joinRoster,
  partyOf,
  removeCurrent,
  toggleMember,
  withFace,
  type Roster,
} from '../lib/roster.ts';
import { debugMode, gmMode } from '../lib/mode-store.ts';
import { loadRoster, saveRoster } from '../lib/roster-store.ts';
import { book, coming, scenarios } from './data.ts';
import { GmSceneEditor } from './GmSceneEditor.tsx';

/**
 * 「遊ぶ」：キャラクターを作る・冒険者証・シナリオを遊ぶ、の3つの機能をつなぐ。
 * 機能どうしは互いを知らないので、ここ（app）で組み合わせる。
 * 冒険者は名簿で何人も持て（#132）、4人までのパーティーを組める（#147）。シナリオはパーティーで遊ぶ。名簿が空か、新しく登録するときは作る。いれば冒険者の酒場で冒険者とシナリオを選ぶ。
 */
export function Adventure() {
  const [roster, setRoster] = useState(() => loadRoster(book));
  const [adding, setAdding] = useState(false);
  // 遊んでいるシナリオと、始めたときのパーティー（#147）。仲間が名簿に加わっても、遊んでいるあいだは替えない。
  // at はパーティーの名簿の中の位置で、結末で特徴を付ける（#161）のに使う
  const [playing, setPlaying] = useState<{
    scenario: Scenario;
    party: Character[];
    at: number[];
  }>();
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
        debug={debugMode.load()}
        SceneEditor={gmMode.load() ? GmSceneEditor : undefined}
        onBack={() => {
          setPlaying(undefined);
        }}
        onJoin={(joined) => {
          const next = joinRoster(roster, joined);
          if (next !== roster) keep(next);
        }}
        onAdopt={(by, card) => {
          const i = playing.at[by];
          if (i !== undefined) keep(adoptAt(roster, i, card));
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
        setPlaying({ scenario: s, party: partyOf(roster), at: roster.party });
        window.scrollTo(0, 0);
      }}
      onToggle={(i) => {
        keep(toggleMember(roster, i));
      }}
      onAdd={() => {
        setAdding(true);
      }}
      onFace={(i, face) => {
        keep(withFace(roster, i, face));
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
