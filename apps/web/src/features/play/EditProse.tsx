import { pathKey, type TextEdit, type TextPath } from '@cartagraph/core/scenario/edit.ts';

/**
 * 物語の文を、その場で書き換える欄（#29）。{名前} などは置き換えずに、そのまま直す。
 * 元の文に戻したら、直しから外す（onEdit に after: undefined を渡す）。
 */
export function EditProse({
  base,
  lines,
  edits,
  onEdit,
}: {
  base: TextPath;
  lines: string[];
  edits: Record<string, TextEdit>;
  onEdit: (path: TextPath, before: string, after: string | undefined) => void;
}) {
  return lines.map((before, i) => {
    const path = [...base, i];
    const key = pathKey(path);
    const edited = edits[key];
    return (
      <textarea
        key={key}
        className={edited ? 'edit-line is-edited' : 'edit-line'}
        aria-label={`文 ${String(i + 1)}`}
        rows={Math.ceil(before.length / 18) + 1}
        value={edited?.after ?? before}
        onFocus={(e) => {
          // スマホでは、キーボードが出たあとに、欄を見えている所の上のほうへ送る（#31）
          const el = e.currentTarget;
          setTimeout(() => {
            const top = window.visualViewport?.offsetTop ?? 0;
            window.scrollBy({ top: el.getBoundingClientRect().top - top - 16, behavior: 'smooth' });
          }, 300);
        }}
        onChange={(e) => {
          const after = e.target.value;
          onEdit(path, before, after === before ? undefined : after);
        }}
      />
    );
  });
}
