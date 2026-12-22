import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import { KINDS, kindWithMood } from './kinds.ts';
import './kind.css';

/** 依頼の種別の印（#185）：アイコンと名前。雰囲気があれば「討伐×共闘」のように添える（#187）。size で、札の小さな印と貼り紙の大きな印を分ける */
export function KindMark({
  kind,
  mood,
  size = 'small',
}: {
  kind: ScenarioKind;
  mood?: string;
  size?: 'small' | 'large';
}) {
  const { label, icon } = KINDS[kind];
  return (
    <span className={`kind-mark kind-${size}`}>
      <img src={icon} alt="" aria-hidden />
      {mood ? kindWithMood({ kind, mood }) : label}
    </span>
  );
}
