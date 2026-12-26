import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { ScenarioEditor } from './ScenarioEditor.tsx';
import './write.css';

/**
 * 書く（#168）：JSON を意識せずに、今あるシナリオを部品のフォームで直し、PR にする。
 * 新しいシナリオは、今あるシナリオをコピーして作る
 */
export function Write({
  book,
  world,
  scenarios,
}: {
  book: CharacterBook;
  world: World;
  scenarios: Scenario[];
}) {
  const [picked, setPicked] = useState<Scenario>();
  if (picked) {
    return (
      <ScenarioEditor
        book={book}
        world={world}
        original={picked}
        ids={scenarios.map((s) => s.id)}
        onBack={() => {
          if (window.confirm('シナリオ選びに戻りますか？ PR にしていない直しは消えます。')) {
            setPicked(undefined);
          }
        }}
      />
    );
  }
  return (
    <section className="write">
      <h1>書く</h1>
      <p>
        シナリオを選ぶと、場面が札で並ぶ。札を押すと、その場面を直せる。直したら PR
        にして、作者がマージすると遊ぶ画面に出る。
      </p>
      <div className="write-scenarios">
        {scenarios.map((s) => (
          <ChoiceCard
            key={s.id}
            top="シナリオ"
            name={s.title}
            text={s.summary}
            onChoose={() => {
              setPicked(s);
            }}
          />
        ))}
      </div>
    </section>
  );
}
