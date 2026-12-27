import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { autoPhaseOf } from '@cartagraph/core/board/phase.ts';
import { dealtIn } from '@cartagraph/core/scenario/dealt.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { newCardId, withBeat } from '@cartagraph/core/scenario/write.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { AnswerOption, FormContext } from './form/context.ts';
import { BeatForm } from './form/BeatForm.tsx';

/** カードごとの結果の相手にできるカード：キャラクターのカード・特徴のカードと、シナリオで配る・手に入るカード */
function cardOptions(book: CharacterBook, s: Scenario): AnswerOption[] {
  const all = [
    ...Object.values(book.cards),
    ...Object.values(book.features ?? {}),
    ...dealtIn(s).map((d) => d.card),
  ];
  const seen = new Set<string>();
  return all.flatMap((c) => {
    if (seen.has(c.id)) return [];
    seen.add(c.id);
    return [{ key: c.id, label: `${c.name}（${c.kind}）` }];
  });
}

/** シーンのフォームの部品が知っておくこと：シーン・仲間・持ちうるカードと、カードを足すときの id */
function contextOf(world: World, s: Scenario, at: string): FormContext {
  const held = new Map(dealtIn(s).map((d) => [d.card.id, `${d.card.name}（${d.group}）`]));
  return {
    beats: Object.entries(s.beats).map(([id, b]) => ({ id, title: b.title })),
    companions: Object.entries(s.companions ?? {}).map(([key, c]) => ({ key, label: c.name })),
    held: [...held].map(([key, label]) => ({ key, label })),
    world,
    autoPhase: autoPhaseOf(s, at),
    newCardId: newCardId(s, at),
  };
}

/** 1つのシーンを、部品のフォームで直す（#168） */
export function BeatPart({
  book,
  world,
  draft,
  at,
  onChange,
}: {
  book: CharacterBook;
  world: World;
  draft: Scenario;
  /** 直すシーンの id */
  at: string;
  onChange: (draft: Scenario) => void;
}) {
  const beat = draft.beats[at];
  return beat ? (
    <BeatForm
      key={at}
      beat={beat}
      cards={cardOptions(book, draft)}
      ctx={contextOf(world, draft, at)}
      onChange={(b) => {
        onChange(withBeat(draft, at, b));
      }}
    />
  ) : null;
}
