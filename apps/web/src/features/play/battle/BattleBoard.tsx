import { useState } from 'react';
import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle/battle.ts';
import type { Sheet } from '../usePlay.ts';
import { CountTrack } from './CountTrack.tsx';
import { FighterCard } from './fighter/FighterCard.tsx';
import { FighterDetail } from './fighter/FighterDetail.tsx';
import './battle.css';

/** 敵の HP は、数字で見せない（#115） */
export function BattleBoard({
  battle,
  artOf,
  sheetOf,
  target,
  onTarget,
}: {
  battle: BattleState;
  artOf: (f: Fighter) => string | undefined;
  sheetOf: (key: string) => Sheet | undefined;
  target: string | undefined;
  onTarget: (key: string) => void;
}) {
  const [seen, setSeen] = useState<string>();
  const ours = battle.fighters.filter((f) => f.side !== 'foe');
  const foes = battle.fighters.filter((f) => f.side === 'foe');
  const turn = turnOf(battle);
  const solo = battle.fighters.filter((f) => f.side === 'pc').length === 1;
  const whose = !turn || (turn.side === 'pc' && solo) ? 'あなた' : turn.name;
  const aimed = foes.find((f) => f.key === target && f.hp > 0) ?? foes.find((f) => f.hp > 0);
  const shown = battle.fighters.find((f) => f.key === seen);
  // もう狙っている敵を押したら、くわしく見せる（#462）
  const press = (f: Fighter) => {
    if (f.side === 'foe' && f.hp > 0 && f !== aimed) onTarget(f.key);
    else setSeen(f.key);
  };
  const row = (list: Fighter[], side: string) => (
    <ul className={`side ${side}`}>
      {list.map((f) => (
        <li key={f.key}>
          <FighterCard
            f={f}
            art={artOf(f)}
            turn={f === turn}
            {...(f.side === 'foe' ? { aimed: f === aimed } : {})}
            onPress={() => {
              press(f);
            }}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="battle">
      <p className="round">
        ラウンド {battle.round}
        {turn ? `　カウント ${String(turn.count)}` : ''}　{whose}の手番
      </p>
      <div className="battle-field">
        <CountTrack battle={battle} />
        <div className="cards">
          {row(foes, 'foes')}
          {row(ours, 'ours')}
        </div>
      </div>
      {shown ? (
        <FighterDetail
          f={shown}
          art={artOf(shown)}
          sheet={sheetOf(shown.key)}
          onClose={() => {
            setSeen(undefined);
          }}
        />
      ) : null}
    </div>
  );
}
