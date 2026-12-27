import type { ReactNode } from 'react';
import { Help } from '../../components/guide/Help.tsx';

export function ModeCheck({
  name,
  on,
  onChange,
  children,
}: {
  name: string;
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Help
      about={name}
      head={
        <label className="check">
          <input
            type="checkbox"
            checked={on}
            onChange={(e) => {
              onChange(e.target.checked);
            }}
          />
          {name}
        </label>
      }
    >
      <p>{children}この端末のブラウザにだけ保存する。</p>
    </Help>
  );
}
