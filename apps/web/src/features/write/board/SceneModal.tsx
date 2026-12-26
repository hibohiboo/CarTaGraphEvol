import type { ReactNode } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Modal } from '../../../components/modal/Modal.tsx';

/** 盤の札を押すと開く、1つの場面を直す窓（#237）。children に場面のフォームを入れる */
export function SceneModal({
  scenario,
  at,
  onRemove,
  onClose,
  children,
}: {
  scenario: Scenario;
  /** 直す場面の id */
  at: string;
  onRemove: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const beat = scenario.beats[at];
  const isStart = at === scenario.start;
  return (
    <Modal label={beat?.title ?? at} onClose={onClose}>
      <div className="scene-modal">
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
