import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { License } from '../../components/license/License.tsx';
import { LicenseTab } from '../../components/license/LicenseTab.tsx';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, PARTY_MAX, partyLabel, partyRangeOf } from '@cartagraph/core/game/party.ts';
import { currentOf, type Roster } from '../../lib/roster.ts';
import { RosterPanel } from './RosterPanel.tsx';
import './home.css';

/**
 * 冒険者の酒場：パーティーを組み、シナリオを選ぶところ。
 * シナリオの上に名簿を並べ、パーティーに入れる・外す（4人まで。#147）・新しく登録するができる（#132・#139）。
 * シナリオの札には遊べる人数を出し、パーティーの人数が合わなければ押せない（#147）。
 * 冒険者証（キャラカード）は、ふだん閉じておき、右上の印から開く（#22）。名簿から外すのは、冒険者証の中で行う
 */
export function Home({
  book,
  roster,
  scenarios,
  coming,
  onPlay,
  onToggle,
  onAdd,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  scenarios: Scenario[];
  coming: ComingScenario[];
  onPlay: (s: Scenario) => void;
  onToggle: (i: number) => void;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ch = currentOf(roster);
  if (!ch) return null;
  return (
    <section className="home">
      <div className="home-head">
        <h1>冒険者の酒場</h1>
        <LicenseTab
          name={ch.name}
          open={open}
          onToggle={() => {
            setOpen(!open);
          }}
        />
      </div>
      {open ? (
        <div className="license-panel">
          <License book={book} character={ch} />
          <button type="button" className="secondary" onClick={onRemove}>
            名簿から外す
          </button>
        </div>
      ) : null}
      <h2>
        パーティー（{roster.party.length}／{PARTY_MAX}人）
      </h2>
      <RosterPanel book={book} roster={roster} onToggle={onToggle} onAdd={onAdd} />
      <h2>シナリオ</h2>
      <div className="hand">
        {scenarios.map((s) => {
          const fits = fitsParty(s, roster.party.length);
          const label = partyLabel(partyRangeOf(s));
          return (
            <ChoiceCard
              key={s.id}
              top="シナリオ"
              name={s.title}
              text={s.summary}
              note={fits ? label : `${label}で遊ぶ`}
              onChoose={
                fits
                  ? () => {
                      onPlay(s);
                    }
                  : undefined
              }
            />
          );
        })}
        {coming.map((s) => (
          <ChoiceCard key={s.title} top="準備中" name={s.title} text={s.summary} />
        ))}
      </div>
    </section>
  );
}
