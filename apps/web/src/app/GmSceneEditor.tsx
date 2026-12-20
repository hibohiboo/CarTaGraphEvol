import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BeatEditor } from '../features/write/BeatEditor.tsx';
import { book } from './data.ts';

/** 遊びながら、いまの場面を直す（#168）。「遊ぶ」と「書く」は互いを知らないので、ここでつなぐ */
export function GmSceneEditor(props: {
  original: Scenario;
  draft: Scenario;
  at: string;
  onChange: (draft: Scenario) => void;
}) {
  return <BeatEditor book={book} {...props} />;
}
