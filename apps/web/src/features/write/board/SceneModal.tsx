import type { ReactNode } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Modal } from '../../../components/modal/Modal.tsx';

/** ボードのカードを押すと開く、1つのシーンを直す窓（#237）。children にシーンのフォームを入れる */
export function SceneModal({
  scenario,
  at,
  onRemove,
  onClose,
  children,
}: {
  scenario: Scenario;
  /** 直すシーンの id */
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
            このシーンを消す
          </button>
        )}
      </div>
    </Modal>
  );
}
