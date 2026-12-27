import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import { BeatPart } from './BeatPart.tsx';
import { DraftBar } from './DraftBar.tsx';

/** 遊んでいる途中の「シーンを直す」（#168）：いまのシーンのフォームと、検査・PR の帯。直したシナリオ（draft）は呼ぶ側が持つ */
export function BeatEditor({
  book,
  world,
  original,
  draft,
  at,
  onChange,
}: {
  book: CharacterBook;
  world: World;
  /** 直す前のシナリオ（アプリが読んだもの） */
  original: Scenario;
  draft: Scenario;
  /** 直すシーンの id */
  at: string;
  onChange: (draft: Scenario) => void;
}) {
  return (
    <div className="write">
      <BeatPart book={book} world={world} draft={draft} at={at} onChange={onChange} />
      <DraftBar book={book} original={original} draft={draft} />
    </div>
  );
}
