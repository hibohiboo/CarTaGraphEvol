export interface MenuItem {
  label: string;
  /** 省くと、押せない項目になる */
  onSelect?: (() => void) | undefined;
}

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
