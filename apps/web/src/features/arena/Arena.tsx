import { useState } from 'react';
import { atLevel, pickRest, pickSkill, skillsOf } from '@cartagraph/core/card/growth.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Choices } from './Choices.tsx';
import { SkillChoices } from './SkillChoices.tsx';
import './arena.css';

const foesOf = (s: Scenario): string =>
  s.beats[s.start]?.battle?.foes.map((f) => f.name).join('・') ?? '';

/** 戦闘・レベル・技を選んで、戦闘だけを試す（#460） */
export function Arena({
  book,
  cast,
  battles,
  onFight,
}: {
  book: CharacterBook;
  cast: Character[];
  battles: Scenario[];
  onFight: (battle: Scenario, party: Character[]) => void;
}) {
  const raised = (level: number) => cast.map((ch) => atLevel(book, ch, level));
  const [at, setAt] = useState(0);
  const [party, setParty] = useState(() => raised(1));
  const level = party[0] && skillsOf(book, party[0])?.level;
  const battle = battles[at];
  return (
    <section className="arena">
      <h1>戦闘を試す</h1>
      <Choices
        label="戦闘"
        wide
        items={battles.map((s, i) => ({
          key: s.id,
          text: s.title,
          sub: foesOf(s),
          on: i === at,
          onPick: () => {
            setAt(i);
          },
        }))}
      />
      <Choices
        label="レベル"
        items={(book.growth?.xp ?? []).map((_, i) => ({
          key: String(i),
          text: String(i + 1),
          on: i + 1 === level,
          onPick: () => {
            setParty(raised(i + 1));
          },
        }))}
      />
      {party.map((ch, i) => (
        <SkillChoices
          key={ch.name}
          book={book}
          who={ch}
          onPick={(id) => {
            setParty(party.map((x, j) => (j === i ? pickSkill(book, x, id) : x)));
          }}
          onKeep={(ids) => {
            if (!level) return;
            const again = ids.reduce((x, id) => pickSkill(book, x, id), atLevel(book, ch, level));
            setParty(party.map((x, j) => (j === i ? again : x)));
          }}
        />
      ))}
      <button
        type="button"
        disabled={!battle}
        onClick={() => {
          if (!battle) return;
          const ready = party.map((ch) => pickRest(book, ch));
          setParty(ready);
          onFight(battle, ready);
        }}
      >
        戦う
      </button>
    </section>
  );
}
