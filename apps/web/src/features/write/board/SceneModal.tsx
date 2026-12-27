import type { ReactNode } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Modal } from '../../../components/modal/Modal.tsx';

export function SceneModal({
  scenario,
  beatId,
  onRemove,
  onClose,
  children,
}: {
  scenario: Scenario;
  beatId: string;
  onRemove: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const beat = scenario.beats[beatId];
  const isStart = beatId === scenario.start;
  return (
    <Modal label={beat?.title ?? beatId} onClose={onClose}>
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
