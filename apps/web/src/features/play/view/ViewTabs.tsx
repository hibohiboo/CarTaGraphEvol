import { Tabs } from '../../../components/tabs/Tabs.tsx';
import type { PlayView, usePlayView } from './usePlayView.ts';
import './view.css';

const LABELS: Record<PlayView, string> = {
  story: '物語',
  road: '旅路ボード',
  log: '過去ログ',
};

/** 応えを読んでいるあいだは先が見えてしまい、白紙のカードに書くあいだはシーンの描写が要るので、物語だけにする */
export function ViewTabs({ view, setView, busy, views }: ReturnType<typeof usePlayView>) {
  if (views.length === 1) return null;
  const tabs = views.map((id) => ({ id, label: LABELS[id] }));
  return <Tabs tabs={tabs} at={view} off={busy ? ['road', 'log'] : undefined} onPick={setView} />;
}
