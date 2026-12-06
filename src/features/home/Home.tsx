import { ChoiceCard } from '../../components/ChoiceCard.tsx';
import type { Character, CharacterBook } from '../../domain/card/types.ts';
import type { ComingScenario, Scenario } from '../../domain/scenario/types.ts';
import './home.css';
import { License } from './License.tsx';

/** 冒険者証（キャラカード）と、シナリオを選ぶところ */
export function Home({
  book,
  character: ch,
  scenarios,
  coming,
  onPlay,
  onRemake,
}: {
  book: CharacterBook;
  character: Character;
  scenarios: Scenario[];
  coming: ComingScenario[];
  onPlay: (s: Scenario) => void;
  onRemake: () => void;
}) {
  return (
    <section className="home">
      <License book={book} character={ch} />
      <h2>シナリオを選ぶ</h2>
      <div className="hand">
        {scenarios.map((s) => (
          <ChoiceCard
            key={s.id}
            top="シナリオ"
            name={s.title}
            text={s.summary}
            onChoose={() => {
              onPlay(s);
            }}
          />
        ))}
        {coming.map((s) => (
          <ChoiceCard key={s.title} top="準備中" name={s.title} text={s.summary} />
        ))}
      </div>
      <button type="button" className="secondary" onClick={onRemake}>
        冒険者を作り直す
      </button>
    </section>
  );
}
