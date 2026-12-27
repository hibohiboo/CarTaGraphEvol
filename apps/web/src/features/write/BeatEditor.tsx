import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import { BeatPart } from './BeatPart.tsx';
import { DraftBar } from './draft/DraftBar.tsx';

export function BeatEditor({
  book,
  world,
  original,
  draft,
  beatId,
  onChange,
}: {
  book: CharacterBook;
  world: World;
  /** アプリが読んだ、直す前のシナリオ */
  original: Scenario;
  draft: Scenario;
  beatId: string;
  onChange: (draft: Scenario) => void;
}) {
  return (
    <div className="write">
      <BeatPart book={book} world={world} draft={draft} beatId={beatId} onChange={onChange} />
      <DraftBar book={book} original={original} draft={draft} />
    </div>
  );
}
