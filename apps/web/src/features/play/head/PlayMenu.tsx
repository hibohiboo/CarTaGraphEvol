/** メニューの1つの項目 */
export interface MenuItem {
  label: string;
  /** 省くと、いまは押せない項目になる */
  onSelect?: (() => void) | undefined;
}

/**
 * 遊ぶ画面のメニュー（#141）：たまにしか使わない道具（読み返す・文を直す・気づき・やめる）を、上の帯の1つのボタンにまとめる。
 * 項目を押すと、メニューは閉じる
 */
export function PlayMenu({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: MenuItem[];
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="play-menu">
      {items.map(({ label, onSelect }) => (
        <button
          key={label}
          type="button"
          className="secondary"
          disabled={!onSelect}
          onClick={() => {
            onClose();
            onSelect?.();
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
