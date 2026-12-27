import { useId, useState, type ReactNode } from 'react';
import './guide.css';

export function Help({
  about,
  head,
  children,
}: {
  about: string;
  head?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="help">
      <div className="help-head">
        {head}
        <button
          type="button"
          aria-label={`${about}の助け`}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
          }}
        >
          ？
        </button>
      </div>
      <div className="help-body" id={id} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
