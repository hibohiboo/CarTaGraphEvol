import { turnOf, type BattleState } from '@cartagraph/core/game/battle.ts';
import { FighterRow } from './FighterRow.tsx';
import './battle.css';

/**
 * 戦闘の盤（#104）：ラウンドと、冒険者側・敵の HP とカウント。
 * 敵を押すと、狙う敵になる。倒れた者は薄く出す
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
  return (
    <div className="battle">
      <p className="round">
        ラウンド {battle.round}　{whose}の手番
      </p>
      <ul className="side foes">
        {foes.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              className={f.hp > 0 ? 'fighter' : 'fighter is-down'}
              aria-pressed={f === aimed}
              disabled={f.hp <= 0}
              onClick={() => {
                onTarget(f.key);
              }}
            >
              <FighterRow f={f} />
            </button>
          </li>
        ))}
      </ul>
      <ul className="side ours">
        {ours.map((f) => (
          <li key={f.key} className={f.hp > 0 ? 'fighter' : 'fighter is-down'}>
            <FighterRow f={f} />
          </li>
        ))}
      </ul>
      <p className="hint">敵を押すと、狙う相手を選べる</p>
    </div>
  );
}
