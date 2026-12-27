import type { Joined } from '../card/types.ts';
import { metOf } from './companions.ts';
import { currentBeat, type Play } from './play.ts';

/**
 * 酒場に登録する仲間（#147）。結末のシーンの join に書いた仲間のうち、そこに着いたとき、いっしょにいる仲間。
 * シナリオに書いた冒険者の値のまま、出会ったシナリオの題を添えて冒険者にする。結末でなければ空
 */
export function joinersOf(play: Play): Joined[] {
  const { end, join = [] } = currentBeat(play);
  if (!end) return [];
  return metOf(play.scenario, play.held).flatMap(({ id, companion: c }) =>
    join.includes(id) && c.adventurer
      ? [
          {
            name: c.name,
            text: c.text,
            from: play.scenario.title,
            adventurer: c.adventurer,
            ...(c.face ? { face: c.face } : {}),
          },
        ]
      : [],
  );
}
