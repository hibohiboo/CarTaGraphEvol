import { useState } from 'react';
import { flushSync } from 'react-dom';
import { anchorOf, type Section } from './contents.ts';

function jump(id: string): void {
  document.getElementById(anchorOf(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** ページの場所は hash（#/rules）で表しているので、リンクではなくボタンで見出しへ動かす */
export function Toc({ contents }: { contents: Section[] }) {
  const [open, setOpen] = useState(false);
  const tree = (list: Section[]) => (
    <ul>
      {list.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => {
              // 開いた目次が縮むぶん、見出しがずれるので、閉じてから動かす
              flushSync(() => {
                setOpen(false);
              });
              jump(s.id);
            }}
          >
            {s.title}
          </button>
          {s.children && tree(s.children)}
        </li>
      ))}
    </ul>
  );
  return (
    <aside className={open ? 'toc open' : 'toc'} aria-label="目次">
      <button
        type="button"
        className="toc-toggle"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        目次
      </button>
      {tree(contents)}
    </aside>
  );
}
