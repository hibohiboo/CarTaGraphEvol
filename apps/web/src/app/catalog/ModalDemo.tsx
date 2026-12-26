import { useState } from 'react';
import { Modal } from '../../components/modal/Modal.tsx';

/** 窓（components/modal/Modal.tsx）の見本：押すと開く */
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
