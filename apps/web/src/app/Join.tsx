import type { Character } from '@cartagraph/core/card/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Greeting } from '../features/create/Greeting.tsx';
import { gmMode } from '../lib/mode-store.ts';
import { book } from './data.ts';

/**
 * 新しい冒険者の登録。ふだんは受付嬢ごっこ（#218）で、答え終わるとそのまま1話目を始める（onStart）。
 * GM モードなら、生まれと職業を持つ冒険者を作る。いまは隠している依頼を遊ぶため
 */
export function Join({
  deal,
  onDone,
  onStart,
  onCancel,
}: {
  /** もう冒険者がいるか（二人目からは、生まれと職業のカードを配る。#132） */
  deal: boolean;
  onDone: (ch: Character) => void;
  onStart: (ch: Character) => void;
  onCancel: () => void;
}) {
  return gmMode.load() ? (
    <Create book={book} deal={deal} onDone={onDone} onCancel={onCancel} />
  ) : (
    <Greeting book={book} onDone={onStart} onCancel={onCancel} />
  );
}
