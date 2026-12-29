import type { ComponentProps } from 'react';
import type { ComingScenario } from '@cartagraph/core/scenario/types.ts';
import { ChoiceCard } from '../card/ChoiceCard.tsx';
import { KINDS, kindWithMood } from '../kind/kinds.ts';
import './quest.css';

/** 納屋裏・酒場・シナリオ編集の見本で、同じ見え方にする（#309） */
export function QuestCard({
  quest,
  ...rest
}: { quest: ComingScenario } & Pick<
  ComponentProps<typeof ChoiceCard>,
  'note' | 'tone' | 'onChoose'
>) {
  return (
    <ChoiceCard
      top={kindWithMood(quest)}
      icon={KINDS[quest.kind].icon}
      name={quest.title}
      text={quest.summary}
      {...rest}
    />
  );
}
