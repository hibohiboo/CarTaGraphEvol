import type { Move } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { NumberField } from '../../../../components/form/NumberField.tsx';

const EMPTY_MOVE: Move = { name: '', count: 3, damage: 1 };

/** 行動は1つは要るので、最後の1つは消せない */
export function MovesForm({
  moves,
  onChange,
}: {
  moves: Move[];
  onChange: (moves: Move[]) => void;
}) {
  const put = (i: number, m: Move) => {
    onChange(moves.map((x, j) => (j === i ? m : x)));
  };
  const flag = (i: number, m: Move, key: 'once' | 'guard', label: string) => (
    <label className="check">
      <input
        type="checkbox"
        checked={Boolean(m[key])}
        onChange={(e) => {
          put(i, setOptional(m, key, e.target.checked || undefined));
        }}
      />
      {label}
    </label>
  );
  return (
    <div className="moves">
      <p className="field-label">行動</p>
      {moves.map((m, i) => (
        <div key={i} className="move">
          <div className="field-row">
            <label>
              行動の名前
              <input
                value={m.name}
                onChange={(e) => {
                  put(i, { ...m, name: e.target.value });
                }}
              />
            </label>
            <NumberField
              label="カウント"
              value={m.count}
              min={1}
              onChange={(count) => {
                put(i, { ...m, count });
              }}
            />
            <NumberField
              label="ダメージ"
              value={m.damage}
              min={0}
              onChange={(damage) => {
                put(i, { ...m, damage });
              }}
            />
            <NumberField
              label="何回に1回"
              value={m.every ?? 1}
              min={1}
              onChange={(n) => {
                put(i, setOptional(m, 'every', n > 1 ? n : undefined));
              }}
            />
          </div>
          <label>
            予告の文
            <input
              value={m.sign ?? ''}
              onChange={(e) => {
                put(i, setOptional(m, 'sign', e.target.value || undefined));
              }}
            />
          </label>
          {flag(i, m, 'once', '1戦闘に1回だけ')}
          {flag(i, m, 'guard', 'かばう（次の手番まで、敵の攻撃を引き受ける）')}
          <button
            type="button"
            className="secondary"
            disabled={moves.length <= 1}
            onClick={() => {
              onChange(moves.filter((_, j) => j !== i));
            }}
          >
            この行動を消す
          </button>
        </div>
      ))}
      <button
        type="button"
        className="secondary"
        onClick={() => {
          onChange([...moves, EMPTY_MOVE]);
        }}
      >
        行動を足す
      </button>
    </div>
  );
}
