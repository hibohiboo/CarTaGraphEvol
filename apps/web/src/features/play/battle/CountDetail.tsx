import type { Fighter } from '@cartagraph/core/game/battle.ts';
import { CountIcon } from './CountIcon.tsx';

/** マスの右に出す吹き出し（#115）：まとめた者たちの印と、押した者の名前 */
export function CountDetail({
  open,
  named,
  next,
  onName,
}: {
  open: Fighter[];
  named: Fighter | undefined;
  next: Fighter | undefined;
  onName: (key: string) => void;
}) {
  if (open.length < 2 && !named) return null;
  return (
    <div className="count-detail">
      {open[0] && open.length > 1 ? <span>カウント {open[0].count}：</span> : null}
      {open.length > 1
        ? open.map((f) => (
            <CountIcon
              key={f.key}
              fighters={[f]}
              next={f === next}
              pressed={f === named}
              onPress={() => {
                onName(f.key);
              }}
            />
          ))
        : null}
      {named ? (
        <span className="count-name">
          {named.name}（カウント {named.count}）
        </span>
      ) : null}
    </div>
  );
}
