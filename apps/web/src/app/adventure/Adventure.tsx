import { useState, useSyncExternalStore } from 'react';
import { isCityPage, pageFor, useInnPage } from '../../features/home/useInnPage.ts';
import { gmMode, subscribeModes } from '../../lib/mode-store.ts';
import { city } from '../data.ts';
import { City } from './City.tsx';
import { Inn } from './Inn.tsx';
import type { Adventuring } from './Playing.tsx';

/** 機能どうしは互いを知らないので、ここ（app）で組み合わせる */
export function Adventure() {
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const page = pageFor(useInnPage(), gm);
  const [inCity, setInCity] = useState<Adventuring>();
  // 遊んでいるあいだに「戻る」を押しても、ベルハイムの話を続ける
  if (isCityPage(page) || inCity) {
    return <City campaign={city} page={page} gm={gm} playing={inCity} onPlaying={setInCity} />;
  }
  return <Inn gm={gm} page={page} />;
}
