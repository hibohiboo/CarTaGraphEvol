import type { ReactNode } from 'react';
import { partyNoteOf } from '@cartagraph/core/game/party/party.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { QuestCard } from '../../../components/quest/QuestCard.tsx';
import { ScenarioHead } from './ScenarioHead.tsx';

export function ScenarioAbout({
  scenario,
  onChange,
  children,
}: {
  scenario: Scenario;
  onChange: (s: Scenario) => void;
  children: ReactNode;
}) {
  return (
    <>
      <ScenarioHead
        scenario={scenario}
        onChange={onChange}
        sample={
          <div className="hand tall inn-cards quest-sample">
            <QuestCard quest={scenario} note={partyNoteOf(scenario)} />
          </div>
        }
      />
      {children}
    </>
  );
}
