import { useState } from 'react';
import { Modal } from '../../components/modal/Modal.tsx';

export function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        窓を開く
      </button>
      {open ? (
        <Modal
          label="見本"
          onClose={() => {
            setOpen(false);
          }}
        >
          <p className="lead">カードの上に重ねて出す</p>
        </Modal>
      ) : null}
    </>
  );
}
