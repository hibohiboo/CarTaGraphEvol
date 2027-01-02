import { isGrower, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { Choices } from './Choices.tsx';

/** 選んだ技をもう一度押すと、その人の選び直しになる */
export function SkillChoices({
  book,
  who,
  onPick,
  onReset,
}: {
  book: CharacterBook;
  who: Character;
  onPick: (id: string) => void;
  onReset: () => void;
}) {
  const picked = (isGrower(who) ? (who.grown.picks ?? []) : []).flatMap(
    (id) => book.acts[id] ?? [],
  );
  const choices = skillsOf(book, who)?.choices ?? [];
  if (picked.length + choices.length === 0) return null;
  return (
    <Choices
      label={`${who.name}の技`}
      items={[
        ...picked.map((a) => ({ key: a.id, text: a.name, on: true, onPick: onReset })),
        ...choices.map((a) => ({
          key: a.id,
          text: a.name,
          on: false,
          onPick: () => {
            onPick(a.id);
          },
        })),
      ]}
    />
  );
}
