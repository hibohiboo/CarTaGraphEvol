import { useState } from 'react';
import { adopt } from '@cartagraph/core/card/features.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import type { LogScene } from '@cartagraph/core/game/footprint/log.ts';
import {
  decideFinds,
  finishAdventure,
  joinRoster,
  type Roster,
} from '@cartagraph/core/roster/roster.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Play, type Newcomers } from '../../features/play/Play.tsx';
import { debugMode, gmMode } from '../../lib/mode-store.ts';
import { book, scenarios } from '../data.ts';
import { GmSceneEditor } from '../GmSceneEditor.tsx';
import { useGrowth } from './useGrowth.tsx';
import { useRemember } from './useRemember.ts';

/** 仲間が名簿に加わっても、遊んでいるあいだのパーティーは替えない */
export interface Adventuring {
  scenario: Scenario;
  party: Character[];
  told?: LogScene[];
  /** どのページから始めたか */
  from: 'guild' | 'board' | 'city';
}

export interface AdventuringProps {
  gm: boolean;
  playing: Adventuring | undefined;
  onPlay: (next: Adventuring) => void;
  onLeave: () => void;
}

/** 遊んだ結果を、名簿と冒険の記憶に残す */
export function Playing({
  now,
  roster,
  onKeep,
  gm,
  onBack,
}: {
  now: Adventuring;
  roster: Roster;
  onKeep: (r: Roster) => void;
  gm: boolean;
  onBack: () => void;
}) {
  const { scenario, told } = now;
  const [party, setParty] = useState(now.party);
  const [newcomers, setNewcomers] = useState<Newcomers>();
  const { note, remember } = useRemember();
  const { growth, noteGrowth, party: grown } = useGrowth(party, roster, onKeep);
  // ベルハイムは GM モードで入るので、GM モードでも結末カードと経験点を残す（#416）
  const isUnfiled = () => gmMode.load() && now.from !== 'city';
  return (
    <Play
      book={book}
      party={grown}
      scenario={scenario}
      scenarios={scenarios}
      told={told}
      onEnd={remember}
      onFinish={(ending) => {
        const at = new Date().toISOString();
        const next = finishAdventure(roster, ending, at, isUnfiled(), book);
        noteGrowth(ending);
        if (next !== roster) onKeep(next);
      }}
      unfiled={isUnfiled()}
      growth={growth}
      note={note}
      debug={debugMode.load()}
      SceneEditor={gm ? GmSceneEditor : undefined}
      onBack={() => {
        onBack();
        window.scrollTo(0, 0);
      }}
      newcomers={newcomers}
      onJoin={(joined, run) => {
        const next = joinRoster(roster, joined);
        if (next === roster) return;
        onKeep(next);
        setNewcomers({ run, names: next.list.slice(roster.list.length).map((c) => c.name) });
      }}
      onAdopt={(by, cards, shown) => {
        const id = party[by]?.id;
        if (id) onKeep(decideFinds(roster, id, shown, cards));
        // 「もう一度」で、加えたカードを持って遊べるように、遊んでいるパーティーにも加える（#201）
        setParty(party.map((c, j) => (j === by ? cards.reduce(adopt, c) : c)));
      }}
    />
  );
}
