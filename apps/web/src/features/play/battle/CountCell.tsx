import type { Fighter } from '@cartagraph/core/game/battle.ts';
import { CountDetail } from './CountDetail.tsx';
import { CountIcon } from './CountIcon.tsx';

/**
 * カウントの1マス（#115）：数字と、そこにいる者の印。0 以下のマスは「動き終わり」として色を変える。
 * 印を押して開くと、マスの右に吹き出し（CountDetail）が出る
 */
export function CountCell({
  count,
  fighters,
  next,
  open,
  named,
  onPress,
  onName,
}: {
  count: number;
  fighters: Fighter[];
  next: Fighter | undefined;
  open: boolean;
  named: Fighter | undefined;
  onPress: () => void;
  onName: (key: string) => void;
}) {
  const cls = ['count-cell', count > 0 ? '' : 'is-done', count === 0 ? 'is-zero' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <li className={cls}>
      <span className="count-num">{count}</span>
      {fighters.length > 0 ? (
        <CountIcon
          fighters={fighters}
          next={next !== undefined && fighters.includes(next)}
          pressed={open}
          onPress={onPress}
        />
      ) : null}
      {open ? <CountDetail open={fighters} named={named} next={next} onName={onName} /> : null}
    </li>
  );
}
