import type { Character } from '@cartagraph/core/card/types.ts';
import {
  countOf,
  NATURE_AXES,
  NATURE_NAMES,
  naturesOf,
} from '@cartagraph/core/scenario/natures.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { gmMode } from '../../../lib/mode-store.ts';

/** 遊ぶ人には数を見せない（決定 0066） */
export function Natures({ who, scenarios }: { who: Character; scenarios: Scenario[] }) {
  const natures = naturesOf(scenarios, who.keepsakes);
  if (natures.length === 0 || !gmMode.load()) return null;
  return (
    <>
      <p className="lbl">性格のタグ（GM モードだけ）</p>
      <p className="license-natures">
        {NATURE_AXES.map((axis) => (
          <span key={axis[0]}>
            {axis.map((n) => `${NATURE_NAMES[n]} ${String(countOf(natures, n))}`).join('・')}
          </span>
        ))}
      </p>
    </>
  );
}
