import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { BeatPart } from './BeatPart.tsx';
import { DraftBar } from './DraftBar.tsx';

/** 遊んでいる途中の「場面を直す」（#168）：いまの場面のフォームと、検査・PR の帯。直したシナリオ（draft）は呼ぶ側が持つ */
export function BeatEditor({
  book,
  original,
  draft,
  at,
  onChange,
}: {
  book: CharacterBook;
  /** 直す前のシナリオ（アプリが読んだもの） */
  original: Scenario;
  draft: Scenario;
  /** 直す場面の id */
  at: string;
  onChange: (draft: Scenario) => void;
}) {
  return (
    <div className="write">
      <BeatPart book={book} draft={draft} at={at} onChange={onChange} />
      <DraftBar book={book} original={original} draft={draft} />
    </div>
  );
}
