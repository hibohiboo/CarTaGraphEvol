import { useState } from 'react';
import { anchorOf, contents, type Section } from './contents.ts';

function jump(id: string): void {
  document.getElementById(anchorOf(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * 目次（#62）。広い画面では左に固定し、狭い画面では「目次」ボタンで開く。
 * ページの場所は hash（#/rules）で表しているので、リンクではなくボタンで見出しへ動かす
 */
export function Toc() {
  const [open, setOpen] = useState(false);
  const tree = (list: Section[]) => (
    <ul>
      {list.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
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
