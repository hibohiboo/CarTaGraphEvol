import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { ScenarioEditor } from './ScenarioEditor.tsx';
import './write.css';

/**
 * 書く（#168）：JSON を意識せずに、今あるシナリオを部品のフォームで直し、PR にする。
 * 新しいシナリオは、今あるシナリオをコピーして作る
 */
export function Write({ book, scenarios }: { book: CharacterBook; scenarios: Scenario[] }) {
  const [picked, setPicked] = useState<Scenario>();
  if (picked) {
    return (
      <ScenarioEditor
        book={book}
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
        シナリオを選んで、場面ごとに部品（場面の文・場面の札・札に応じた結果など）を直す。場面を足す・消すこともでき、コピーして新しいシナリオにもできる。直したら
        PR にして、作者がマージすると遊ぶ画面に出る。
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
