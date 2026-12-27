import { turnOf, type BattleState, type Fighter } from '@cartagraph/core/game/battle.ts';
import { CountTrack } from './CountTrack.tsx';
import { FighterCard } from './FighterCard.tsx';
import './battle.css';

/**
 * 戦闘ボード（#104）：ラウンドと、左に縦のカウントのマス、右に戦う者のカード（上が敵、下が味方）。
 * 敵の HP は数字で見せない（#115）。手番の者のカードを目立たせる。敵を押すと、狙う敵になる。倒れた者は薄く出す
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
  // 1人で遊ぶときの冒険者は「あなた」。パーティーなら名前で書く（#147）
  const solo = battle.fighters.filter((f) => f.side === 'pc').length === 1;
  const whose = !turn || (turn.side === 'pc' && solo) ? 'あなた' : turn.name;
  const aimed = foes.find((f) => f.key === target && f.hp > 0) ?? foes.find((f) => f.hp > 0);
  const cls = (f: Fighter) =>
    ['fighter', f.hp > 0 ? '' : 'is-down', f === turn ? 'is-turn' : ''].filter(Boolean).join(' ');
  return (
    <div className="battle">
      <p className="round">
        ラウンド {battle.round}
        {turn ? `　カウント ${String(turn.count)}` : ''}　{whose}の手番
      </p>
      <div className="battle-field">
        <CountTrack battle={battle} />
        <div className="cards">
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
                  <FighterCard f={f} />
                </button>
              </li>
            ))}
          </ul>
          <ul className="side ours">
            {ours.map((f) => (
              <li key={f.key} className={cls(f)}>
                <FighterCard f={f} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="hint">
        敵を押すと狙う相手を選べる。マスの印が上にいる者から動く。印を押すと名前が見える
      </p>
    </div>
  );
}
