import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import { KINDS } from './kinds.ts';
import './kind.css';

/**
 * 依頼の種別の印（#185）：アイコンと名前。雰囲気があれば「討伐×共闘×怪談」のようにすべて添える（#187）。
 * 長ければ × の前で折り返す。size で、小さな印と貼り紙の大きな印を分ける
 */
export function KindMark({
  kind,
  moods = [],
  size = 'small',
}: {
  kind: ScenarioKind;
  moods?: string[] | undefined;
  size?: 'small' | 'large';
}) {
  const { label, icon } = KINDS[kind];
  return (
    <span className={`kind-mark kind-${size}`}>
      <img src={icon} alt="" aria-hidden />
      <span className="kind-words">
        <span>{label}</span>
        {moods.map((m, i) => (
          <span key={`${String(i)}-${m}`}>×{m}</span>
        ))}
      </span>
    </span>
  );
}
