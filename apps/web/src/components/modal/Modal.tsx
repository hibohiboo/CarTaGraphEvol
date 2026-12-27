import { useEffect, useRef, type ReactNode } from 'react';
import './modal.css';

export function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    if (!d.open) d.showModal();
    // 字をなぞって選び、窓の外で離したときに閉じないように、押し始めも見る
    let pressed = false;
    const press = (e: PointerEvent) => {
      pressed = e.target === d;
    };
    // onClose を直に呼ばず、close で閉じる。押したカードにフォーカスが戻る
    const outside = (e: MouseEvent) => {
      if (pressed && e.target === d) d.close();
    };
    d.addEventListener('pointerdown', press);
    d.addEventListener('click', outside);
    return () => {
      d.removeEventListener('pointerdown', press);
      d.removeEventListener('click', outside);
    };
  }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={label} onClose={onClose}>
      <div className="modal-top">
        <button
          type="button"
          className="modal-close"
          aria-label="閉じる"
          onClick={() => {
            ref.current?.close();
          }}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
