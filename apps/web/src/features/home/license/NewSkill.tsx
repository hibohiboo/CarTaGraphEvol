import { skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { SkillPick } from '../../../components/skill/SkillPick.tsx';

/** 結末で選ばずに離れた技を、冒険者証でも選べるようにする（#416） */
export function NewSkill({
  book,
  who,
  onPick,
}: {
  book: CharacterBook;
  who: Character;
  onPick: (id: string) => void;
}) {
  const choices = skillsOf(book, who)?.choices ?? [];
  if (choices.length === 0) return null;
  return (
    <section className="growth" aria-label="覚える技">
      <h2>新しい技</h2>
      <SkillPick name={who.name} acts={choices} onPick={onPick} />
    </section>
  );
}
