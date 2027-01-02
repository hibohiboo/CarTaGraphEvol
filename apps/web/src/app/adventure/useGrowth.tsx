import { useState } from 'react';
import { isGrower, riseOf } from '@cartagraph/core/card/growth.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { Ending } from '@cartagraph/core/roster/memories.ts';
import { hasEnding, type Roster } from '@cartagraph/core/roster/roster.ts';
import { Growth } from '../../components/skill/Growth.tsx';
import type { GrowthView } from '../../features/play/Play.tsx';
import { book } from '../data.ts';

interface Gained {
  run: string;
  xp: number;
  before: Character[];
}

/** 結末でもらった経験点と、上がったレベルを見せる（#416） */
export function useGrowth(party: Character[], roster: Roster) {
  const [gained, setGained] = useState<Gained>();
  const noteGrowth = (e: Ending) => {
    const { run, xp, members } = e;
    // 見つけたカードを選ぶと、結末を知らせ直してくるので、はじめの1度だけ控える
    if (xp === undefined || gained?.run === run || !members.some(isGrower)) return;
    setGained({ run, xp: hasEnding(roster, e) ? 0 : xp, before: roster.list });
  };
  const risen = (gained?.before ?? []).flatMap((was) => {
    const now = roster.list.find((c) => c.id === was.id);
    const rise = now && riseOf(book, was, now);
    return rise ?? [];
  });
  const growth: GrowthView | undefined = gained && {
    run: gained.run,
    view: <Growth xp={gained.xp} risen={risen} />,
  };
  // 「もう一度」で、育った分を持って遊べるように、名簿の今の育ちに合わせる
  const latest = party.map((ch) => {
    const now = roster.list.find((c) => c.id !== undefined && c.id === ch.id);
    return now && isGrower(now) && isGrower(ch) ? { ...ch, grown: now.grown } : ch;
  });
  return { growth, noteGrowth, party: latest };
}
