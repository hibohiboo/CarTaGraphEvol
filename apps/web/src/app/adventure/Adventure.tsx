import { useState, useSyncExternalStore } from 'react';
import { goInn, isCityPage, pageFor, useInnPage } from '../../features/home/useInnPage.ts';
import { gmMode, subscribeModes } from '../../lib/mode-store.ts';
import { city } from '../data.ts';
import { City } from './City.tsx';
import { Inn } from './Inn.tsx';
import type { Adventuring } from './Playing.tsx';

/** 機能どうしは互いを知らないので、ここ（app）で組み合わせる */
export function Adventure() {
  const gm = useSyncExternalStore(subscribeModes, gmMode.load);
  const page = pageFor(useInnPage(), gm);
  const [playing, setPlaying] = useState<Adventuring>();
  // 遊んでいるあいだに「戻る」を押すと、URL だけが前のページに変わる。遊びは続け、やめたときに元のページへ戻す
  const play = {
    gm,
    playing,
    onPlay: setPlaying,
    onLeave: () => {
      if (playing && page !== playing.from) goInn(playing.from);
      setPlaying(undefined);
    },
  };
  const inCity = isCityPage(page);
  if (playing ? playing.from === 'city' : inCity) {
    return <City campaign={city} page={inCity ? page : 'city'} {...play} />;
  }
  return <Inn page={inCity ? 'guild' : page} {...play} />;
}
