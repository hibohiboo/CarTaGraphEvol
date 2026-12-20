import type { ReactNode } from 'react';

/** 作る人向けの切り替え（デバッグモード・GM モード）の欄。この端末のブラウザにだけ保存する */
export function ModeCheck({
  on,
  onChange,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          onChange(e.target.checked);
        }}
      />
      <span>{children}この端末のブラウザにだけ保存します。</span>
    </label>
  );
}
