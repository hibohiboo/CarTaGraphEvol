import type { ReactNode } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { withClimax } from '@cartagraph/core/scenario/write.ts';
import { Modal } from '../../../components/modal/Modal.tsx';

/** 盤の札を押すと開く、1つの場面を直す窓（#237）。children に場面のフォームを入れる */
export function SceneModal({
  scenario,
  at,
  onChange,
  onRemove,
  onClose,
  children,
}: {
  scenario: Scenario;
  /** 直す場面の id */
  at: string;
  onChange: (s: Scenario) => void;
  onRemove: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const beat = scenario.beats[at];
  const isStart = at === scenario.start;
  return (
    <Modal label={beat?.title ?? at} onClose={onClose}>
      <div className="scene-modal">
        {isStart || beat?.end ? null : (
          <label className="check">
            <input
              type="checkbox"
              checked={scenario.climax === at}
              onChange={(e) => {
                onChange(withClimax(scenario, e.target.checked ? at : undefined));
              }}
            />
            クライマックスの場面にする
          </label>
        )}
        {children}
        {isStart ? null : (
          <button type="button" className="secondary" onClick={onRemove}>
            この場面を消す
          </button>
        )}
      </div>
    </Modal>
  );
}
