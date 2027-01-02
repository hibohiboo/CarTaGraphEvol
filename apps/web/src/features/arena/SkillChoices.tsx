import { isGrower, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { Choices } from './Choices.tsx';

/** 選んだ技をもう一度押すと、そこから後ろが選び直しになる */
export function SkillChoices({
  book,
  who,
  onPick,
  onKeep,
}: {
  book: CharacterBook;
  who: Character;
  onPick: (id: string) => void;
  /** これだけを残して、選び直す */
  onKeep: (ids: string[]) => void;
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
        ...picked.map((a, i) => ({
          key: a.id,
          text: a.name,
          on: true,
          onPick: () => {
            onKeep(picked.slice(0, i).map((x) => x.id));
          },
        })),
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
