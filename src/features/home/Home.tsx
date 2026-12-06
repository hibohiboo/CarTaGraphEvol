import { CardView } from '../../components/CardView.tsx';
import { ChoiceCard } from '../../components/ChoiceCard.tsx';
import { handOf, traitOf } from '../../domain/card/character.ts';
import type { Character, CharacterBook } from '../../domain/card/types.ts';
import type { ComingScenario, Scenario } from '../../domain/scenario/types.ts';
import './home.css';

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
      <div className="license">
        <p className="license-top">冒険者証</p>
        <p className="license-name">{ch.name}</p>
        <p className="license-meta">
          生まれ：{traitOf(book.origins, ch.origin).name}　得意：
          {traitOf(book.fortes, ch.forte).name}
        </p>
        <p className="lbl">手札</p>
        <div className="hand">
          {handOf(book, ch).map((c) => (
            <CardView key={c.id} card={c} />
          ))}
        </div>
      </div>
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
