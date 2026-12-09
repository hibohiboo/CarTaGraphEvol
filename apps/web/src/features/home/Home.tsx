import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { License } from '../../components/license/License.tsx';
import { LicenseTab } from '../../components/license/LicenseTab.tsx';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import './home.css';

/**
 * シナリオを選ぶところ。冒険者証（キャラカード）は、ふだん閉じておき、右上の印から開く（#22）
 */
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
  const [open, setOpen] = useState(false);
  return (
    <section className="home">
      <div className="home-head">
        <h1>シナリオを選ぶ</h1>
        <LicenseTab
          name={ch.name}
          open={open}
          onToggle={() => {
            setOpen(!open);
          }}
        />
      </div>
      {open ? (
        <div className="license-panel">
          <License book={book} character={ch} />
          <button type="button" className="secondary" onClick={onRemake}>
            冒険者を作り直す
          </button>
        </div>
      ) : null}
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
    </section>
  );
}
