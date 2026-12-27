import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BeatEditor } from '../features/write/BeatEditor.tsx';
import { book, world } from './data.ts';

/** 「遊ぶ」と「シナリオ編集」は互いを知らないので、ここでつなぐ */
export function GmSceneEditor(props: {
  original: Scenario;
  draft: Scenario;
  beatId: string;
  onChange: (draft: Scenario) => void;
}) {
  return <BeatEditor book={book} world={world} {...props} />;
}
