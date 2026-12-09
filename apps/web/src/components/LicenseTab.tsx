import './license.css';

/** 冒険者証を開け閉めする印（#22・#74） */
export function LicenseTab({
  name,
  open,
  onToggle,
}: {
  name: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="license-tab"
      aria-expanded={open}
      aria-label={open ? '冒険者証を閉じる' : '冒険者証を開く'}
      onClick={onToggle}
    >
      <span className="license-icon" aria-hidden>
        証
      </span>
      {name}
    </button>
  );
}
