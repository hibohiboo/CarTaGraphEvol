import { skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';

/** 全員のレベルを変えて、育ったあとの手触りを試す（#416） */
export function LevelSwitch({
  book,
  party,
  onLevel,
}: {
  book: CharacterBook;
  party: Character[];
  onLevel: (level: number) => void;
}) {
  const now = party[0] && skillsOf(book, party[0])?.level;
  return (
    <p className="level-switch">
      GM：全員のレベル
      {(book.growth?.xp ?? []).map((_, i) => (
        <button
          key={i}
          type="button"
          className="secondary"
          aria-pressed={i + 1 === now}
          aria-label={`レベル${String(i + 1)}`}
          onClick={() => {
            if (i + 1 !== now) onLevel(i + 1);
          }}
        >
          {i + 1}
        </button>
      ))}
    </p>
  );
}
