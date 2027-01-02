import { skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';

/** 全員の経験点を変えて、育ったあとの手触りを試す。レベルは1からになり、上げ直す（#416・#454） */
export function XpSwitch({
  book,
  party,
  onXp,
}: {
  book: CharacterBook;
  party: Character[];
  onXp: (xp: number) => void;
}) {
  const now = party[0] && skillsOf(book, party[0])?.xp;
  return (
    <p className="xp-switch">
      GM：全員の経験点
      {(book.growth?.xp ?? []).map((xp) => (
        <button
          key={xp}
          type="button"
          className="secondary"
          aria-pressed={xp === now}
          aria-label={`経験点${String(xp)}`}
          onClick={() => {
            onXp(xp);
          }}
        >
          {xp}
        </button>
      ))}
    </p>
  );
}
