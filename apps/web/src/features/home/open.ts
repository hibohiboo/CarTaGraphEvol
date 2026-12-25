import { fitsParty } from '@cartagraph/core/game/party.ts';
import { isDone } from '@cartagraph/core/scenario/ending.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { gmMode } from '../../lib/mode-store.ts';

/** 済んでいて、もう受けられないか（#211）。GM モードなら、済んでいても受けられる */
export const isClosed = (s: Scenario, endings: EndCard[], who: string[]): boolean =>
  isDone(s, endings, who) && !gmMode.load();

/** いまのパーティーで受けられる依頼：人数が合い（#147）、済んでいない（#211）。酒場のトップの件数と、掲示板で使う。who はパーティーの冒険者の番号 */
export const openTo = (scenarios: Scenario[], who: string[], endings: EndCard[] = []): Scenario[] =>
  scenarios.filter((s) => fitsParty(s, who.length) && !isClosed(s, endings, who));

/** 掲示板に貼ってある依頼（#218）：隠した依頼（hidden）は、GM モードのときだけ貼る */
export const postedIn = (scenarios: Scenario[]): Scenario[] =>
  scenarios.filter((s) => !s.hidden || gmMode.load());
