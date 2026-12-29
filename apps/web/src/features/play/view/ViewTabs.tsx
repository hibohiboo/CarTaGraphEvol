import { type Tab, Tabs } from '../../../components/tabs/Tabs.tsx';
import type { PlayView, usePlayView } from './usePlayView.ts';
import './view.css';

const TABS: Tab<PlayView>[] = [
  { id: 'story', label: '物語' },
  { id: 'road', label: '旅路ボード' },
];

/** 応えを読んでいるあいだは先が見えてしまい、白紙のカードに書くあいだはシーンの描写が要るので、旅路ボードは押せない */
export function ViewTabs({ view, setView, busy, storyOnly }: ReturnType<typeof usePlayView>) {
  if (storyOnly) return null;
  return <Tabs tabs={TABS} at={view} off={busy ? 'road' : undefined} onPick={setView} />;
}
