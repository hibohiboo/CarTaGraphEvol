/** 1手のあとに、画面を読んで集めたもの */
export interface Seen {
  title: string;
  messages: string[];
  lines: string[];
  cards: string[];
  /** 「見る」カードで、手札がしぼられている */
  narrowed: boolean;
  errors: string[];
}

const row = (label: string, items: string[], separator: string): string[] =>
  items.length > 0 ? [`  ${label}：${items.join(separator)}`] : [];

export function noteOf(put: string, now: Seen, before: Seen | undefined): string {
  const fresh = now.lines.filter((l) => !before?.lines.includes(l) && !now.messages.includes(l));
  return [
    `▶ ${put} → ${now.title}`,
    ...row('メッセージ', now.messages, '\n    '),
    ...row('変わった文', fresh, '\n    '),
    ...row('出せるカード', now.cards, '・'),
    ...(now.narrowed ? ['  手札がしぼられている（「ほかのカードに戻る」で、いつもの手札）'] : []),
    ...row('エラー', now.errors, '\n    '),
  ].join('\n');
}
