import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle.ts';
import { CountTrack, highOf } from './CountTrack.tsx';
import { FighterRow } from './FighterRow.tsx';
import './battle.css';

/**
 * 戦闘の盤（#104）：ラウンドと、戦う者ごとの1行（名前・HP・カウントの帯）。
 * 敵の HP は数字で見せない（#115）。手番の者の行を目立たせる。敵を押すと、狙う敵になる。倒れた者は薄く出す
 */
export function BattleBoard({
  battle,
  target,
  onTarget,
}: {
  battle: BattleState;
  target: string | undefined;
  onTarget: (key: string) => void;
}) {
  const ours = battle.fighters.filter((f) => f.side !== 'foe');
  const foes = battle.fighters.filter((f) => f.side === 'foe');
  const turn = turnOf(battle);
  const whose = !turn || turn.side === 'pc' ? 'あなた' : turn.name;
  const aimed = foes.find((f) => f.key === target && f.hp > 0) ?? foes.find((f) => f.hp > 0);
  const high = highOf(battle);
  const cls = (f: Fighter) =>
    ['fighter', f.hp > 0 ? '' : 'is-down', f === turn ? 'is-turn' : ''].filter(Boolean).join(' ');
  return (
    <div className="battle">
      <p className="round">
        ラウンド {battle.round}　{whose}の手番
      </p>
      <CountTrack battle={battle} />
      <ul className="side foes">
        {foes.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              className={cls(f)}
              aria-pressed={f === aimed}
              disabled={f.hp <= 0}
              onClick={() => {
                onTarget(f.key);
              }}
            >
              <FighterRow f={f} high={high} />
            </button>
          </li>
        ))}
      </ul>
      <ul className="side ours">
        {ours.map((f) => (
          <li key={f.key} className={cls(f)}>
            <FighterRow f={f} high={high} />
          </li>
        ))}
      </ul>
      <p className="hint">敵を押すと狙う相手を選べる。帯の点が左にいる者から動く</p>
    </div>
  );
}
