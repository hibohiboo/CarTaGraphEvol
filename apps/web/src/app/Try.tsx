import { useState, useSyncExternalStore } from 'react';
import { dealFrom } from '@cartagraph/core/card/character.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { FACE_IDS } from '../components/face/faces.ts';
import { BirthStep } from '../features/create/BirthStep.tsx';
import { Play } from '../features/play/Play.tsx';
import { debugMode, gmMode, subscribeModes } from '../lib/mode-store.ts';
import { book, scenarios } from './data.ts';
import { GmSceneEditor } from './GmSceneEditor.tsx';

const forgets = () => undefined;

/** 名簿も冒険の記憶も書き換えずに、1つの話だけを遊ぶ（#368） */
export function Try({ scenario }: { scenario: Scenario }) {
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const [party, setParty] = useState<Character[]>();
  if (!party) {
    return (
      <BirthStep
        book={book}
        title={scenario.title}
        ask="この話だけを試しに遊ぶ。名簿にも、冒険の記憶にも残らない。どの家の子で遊ぶ？"
        leave="遊ばずに、もどる。"
        onDone={(birth) => {
          setParty([{ name: 'リオ', birth, face: dealFrom(FACE_IDS, 1)[0] }]);
        }}
        onCancel={() => {
          location.hash = '#/';
        }}
      />
    );
  }
  return (
    <Play
      book={book}
      party={party}
      scenario={scenario}
      scenarios={scenarios}
      trial
      onEnd={forgets}
      onFinish={forgets}
      onJoin={forgets}
      onAdopt={forgets}
      debug={debugMode.load()}
      SceneEditor={gm ? GmSceneEditor : undefined}
      onBack={() => {
        setParty(undefined);
        window.scrollTo(0, 0);
      }}
    />
  );
}
