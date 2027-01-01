import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { ScenarioEditor } from './ScenarioEditor.tsx';
import {
  discardScenarioDraft,
  draftNoteOf,
  loadScenarioDraft,
  newDraft,
  settleDrafts,
} from './draft/scenario-draft.ts';
import './write.css';

export function Write({
  book,
  world,
  scenarios,
}: {
  book: CharacterBook;
  world: World;
  scenarios: Scenario[];
}) {
  // turn は、編集内容を破棄したときに、書く欄を作り直すための番号
  const [{ picked, turn }, setPicked] = useState<{ picked?: Scenario; turn: number }>(() => {
    settleDrafts(scenarios);
    return { turn: 0 };
  });
  if (picked) {
    return (
      <ScenarioEditor
        book={book}
        world={world}
        key={turn}
        start={loadScenarioDraft(picked.id) ?? newDraft(picked)}
        ids={scenarios.map((s) => s.id)}
        onBack={() => {
          setPicked({ turn });
        }}
        onDiscard={() => {
          discardScenarioDraft(picked.id);
          setPicked({ picked, turn: turn + 1 });
        }}
      />
    );
  }
  return (
    <section className="write">
      <h1>シナリオ編集</h1>
      <p>
        シナリオを選ぶと、依頼の説明・GM 向けの概要と背景・シーンを直せる。直したら PR
        にして、作者がマージすると、みんなのアプリに入る。
      </p>
      <div className="write-scenarios">
        {scenarios.map((s) => (
          <ChoiceCard
            key={s.id}
            top="シナリオ"
            name={s.title}
            text={s.summary}
            note={draftNoteOf(loadScenarioDraft(s.id))}
            onChoose={() => {
              setPicked({ picked: s, turn });
              // 下のシナリオを選んだときに、編集の途中から始まらないように
              window.scrollTo(0, 0);
            }}
          />
        ))}
      </div>
    </section>
  );
}
