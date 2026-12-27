import type { Battle, Foe } from '@cartagraph/core/scenario/types.ts';
import { newFoeId, setOptional } from '@cartagraph/core/scenario/write.ts';
import type { BeatOption } from '../context.ts';
import { FoeForm } from './FoeForm.tsx';

/** 足す敵の初め */
const emptyFoe = (id: string): Foe => ({
  id,
  name: '',
  hp: 3,
  speed: 3,
  evade: 7,
  moves: [{ name: '', count: 3, damage: 1 }],
});

/** 勝敗の行き先の欄。flee は書かなければ逃げられない */
const ENDS = [
  { key: 'win', label: '勝ったら', none: '選ぶ' },
  { key: 'lose', label: '負けたら', none: '選ぶ' },
  { key: 'flee', label: '逃げたら', none: '逃げられない' },
] as const;

/**
 * 戦闘のフォーム（#168）：このシーンに入ると始まる戦闘。敵の並び（足す・複製・消す）と、勝ち・負け・逃げたときの行き先
 */
export function BattleForm({
  battle,
  beats,
  onChange,
}: {
  battle: Battle | undefined;
  beats: BeatOption[];
  onChange: (battle: Battle | undefined) => void;
}) {
  const foes = battle?.foes ?? [];
  const putFoes = (next: Foe[]) => {
    if (battle) onChange({ ...battle, foes: next });
  };
  return (
    <fieldset className="part">
      <legend>戦闘</legend>
      <label className="check">
        <input
          type="checkbox"
          checked={Boolean(battle)}
          onChange={(e) => {
            onChange(
              e.target.checked ? { foes: [emptyFoe(newFoeId([]))], win: '', lose: '' } : undefined,
            );
          }}
        />
        このシーンに入ると戦闘が始まる
      </label>
      {battle ? (
        <p className="part-note">
          回避は、冒険者の攻撃が当たるのに要る 2d6＋能力値。行動は、上から見て使える最初の1つをする
        </p>
      ) : null}
      {battle ? (
        <>
          {foes.map((f, i) => (
            <FoeForm
              key={f.id}
              foe={f}
              onChange={(foe) => {
                putFoes(foes.map((x, j) => (j === i ? foe : x)));
              }}
              onCopy={() => {
                putFoes([...foes, { ...f, id: newFoeId(foes) }]);
              }}
              onRemove={
                foes.length > 1
                  ? () => {
                      putFoes(foes.filter((_, j) => j !== i));
                    }
                  : undefined
              }
            />
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() => {
              putFoes([...foes, emptyFoe(newFoeId(foes))]);
            }}
          >
            敵を足す
          </button>
          <div className="field-row">
            {ENDS.map((end) => (
              <label key={end.key}>
                {end.label}
                <select
                  value={battle[end.key] ?? ''}
                  onChange={(e) => {
                    const to = e.target.value;
                    onChange(
                      end.key === 'flee'
                        ? setOptional(battle, 'flee', to || undefined)
                        : { ...battle, [end.key]: to },
                    );
                  }}
                >
                  <option value="">{end.none}</option>
                  {beats.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}（{b.id}）
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </>
      ) : null}
    </fieldset>
  );
}
