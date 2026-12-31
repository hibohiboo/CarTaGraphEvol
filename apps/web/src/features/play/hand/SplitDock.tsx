import { useState } from 'react';
import type { SplitSpec } from '@cartagraph/core/scenario/types.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { PartyStrip } from '../../../components/party/PartyStrip.tsx';

/** 二手に分かれるとき、手札の代わりに出す（#419） */
export function SplitDock({
  book,
  party,
  split: { ask, pick, groups },
  onSplit,
}: {
  book: CharacterBook;
  party: Character[];
  split: SplitSpec;
  onSplit: (who: number[]) => void;
}) {
  const [who, setWho] = useState<number[]>([]);
  const [first, second] = groups;
  const ready = who.length === pick;
  return (
    <div className="hand-dock split-dock">
      <p>{ask}</p>
      <PartyStrip
        book={book}
        party={party}
        chosen={who}
        topOf={(at) => {
          if (who.includes(at)) return first.label;
          return ready ? second.label : '';
        }}
        onWho={(at) => {
          // 人数より多く選んだら、先に選んだ人を外す
          setWho(who.includes(at) ? who.filter((i) => i !== at) : [...who, at].slice(-pick));
        }}
      />
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          onSplit(who);
        }}
      >
        この組で分かれる
      </button>
    </div>
  );
}
