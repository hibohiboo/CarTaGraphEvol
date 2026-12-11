import type { Fighter } from '@cartagraph/core/game/battle.ts';
import { CountIcon } from './CountIcon.tsx';

/** 開いた印の下に出す欄：まとめた者たちの印と、押した者の名前 */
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
      {open[0] && open.length > 1 ? (
        <span>{open[0].count > 0 ? `カウント ${String(open[0].count)}` : '動き終わり'}：</span>
      ) : null}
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
