import type { Character } from '@cartagraph/core/card/types.ts';
import type { SceneEditor } from '../features/play/PlayBody.tsx';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Play } from '../features/play/Play.tsx';
import { debugMode } from '../lib/mode-store.ts';
import { book, scenarios } from './data.ts';

const forgets = () => undefined;

/** 名簿にも冒険の記憶にも残さずに遊ぶ（#368） */
export function TryPlay({
  scenario,
  party,
  SceneEditor,
  onBack,
}: {
  scenario: Scenario;
  party: Character[];
  SceneEditor?: SceneEditor | undefined;
  onBack: () => void;
}) {
  return (
    <Play
      book={book}
      party={party}
      scenario={scenario}
      scenarios={scenarios}
      trial
      unfiled
      onEnd={forgets}
      onFinish={forgets}
      onJoin={forgets}
      onAdopt={forgets}
      debug={debugMode.load()}
      SceneEditor={SceneEditor}
      onBack={() => {
        onBack();
        window.scrollTo(0, 0);
      }}
    />
  );
}
