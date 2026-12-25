import { useEffect, useRef, type ReactNode } from 'react';

/** 札のことを、カードの並びの上に重ねて出す窓（#228）。閉じると、押したカードの所に戻る */
export function WorldModal({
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
    // 窓の外（幕）を押しても閉じる。close で閉じると、押したカードにフォーカスが戻る
    // 字をなぞって選び、窓の外で離したときに閉じないように、押し始めも見る
    let pressed = false;
    const press = (e: PointerEvent) => {
      pressed = e.target === d;
    };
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
    <dialog ref={ref} className="world-modal" aria-label={label} onClose={onClose}>
      <div className="world-modal-top">
        {' '}
        <button
          type="button"
          className="world-close"
          aria-label="閉じる"
          onClick={() => {
            ref.current?.close();
          }}
        >
          ×
        </button>
      </div>{' '}
      {children}
    </dialog>
  );
}
