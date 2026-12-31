import { fitsParty } from '@cartagraph/core/game/party/party.ts';
import { isDone } from '@cartagraph/core/scenario/ending.ts';
import { storiesOf } from '@cartagraph/core/scenario/facts.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { gmMode } from '../../lib/mode-store.ts';

/** GM モードなら、済んでいても受けられる（#211） */
export const isClosed = (s: Scenario, endings: EndCard[], who: string[]): boolean =>
  isDone(s, endings, who) && !gmMode.load();

export const openTo = (scenarios: Scenario[], who: string[], endings: EndCard[] = []): Scenario[] =>
  scenarios.filter((s) => fitsParty(s, who.length) && !isClosed(s, endings, who));

/** 前の話を終えるまで、次の話は出さない（GM モードなら出す） */
export const readyFor = (
  scenarios: Scenario[],
  who: string[],
  endings: EndCard[] = [],
): Scenario[] =>
  scenarios.filter((s) => {
    const before = scenarios.find((x) => x.id === s.follows);
    const ready = s.follows === undefined || (before && isDone(before, endings, who));
    return !s.hidden && (ready || gmMode.load());
  });

/** 納屋裏に出るのは、納屋裏のキャンペーンの話だけ */
export const campaignOf = (
  scenarios: Scenario[],
  who: string[],
  endings: EndCard[] = [],
): Scenario[] => readyFor(storiesOf(scenarios), who, endings);
