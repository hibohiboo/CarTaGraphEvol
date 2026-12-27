import type { Character } from '@cartagraph/core/card/types.ts';
import { Create } from '../features/create/Create.tsx';
import { Greeting } from '../features/create/Greeting.tsx';
import { gmMode } from '../lib/mode-store.ts';
import { book } from './data.ts';

/** GM モードで生まれと職業を選ばせるのは、いまは隠している依頼を遊ぶため */
export function Join({
  deal,
  onDone,
  onStart,
  onCancel,
}: {
  /** 二人目からは、生まれと職業のカードを配る */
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
