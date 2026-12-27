import type { PlayView, usePlayView } from './usePlayView.ts';
import './view.css';

const TABS: { id: PlayView; label: string }[] = [
  { id: 'story', label: '物語' },
  { id: 'road', label: '旅路ボード' },
];

/** 「物語」と「旅路ボード」の切り替え（#213）。応えを読んでいるあいだは先が見えてしまい、白紙のカードに書くあいだはシーンの描写が要るので、旅路ボードは押せない */
export function ViewTabs({ view, setView, busy, storyOnly }: ReturnType<typeof usePlayView>) {
  if (storyOnly) return null;
  return (
    <div className="view-tabs">
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          disabled={busy && id === 'road'}
          onClick={() => {
            setView(id);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
