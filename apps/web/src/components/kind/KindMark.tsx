import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import { KINDS } from './kinds.ts';
import './kind.css';

/** 依頼の種別の印（#185）：アイコンと名前。size で、札の小さな印と貼り紙の大きな印を分ける */
export function KindMark({
  kind,
  size = 'small',
}: {
  kind: ScenarioKind;
  size?: 'small' | 'large';
}) {
  const { label, icon } = KINDS[kind];
  return (
    <span className={`kind-mark kind-${size}`}>
      <img src={icon} alt="" aria-hidden />
      {label}
    </span>
  );
}
