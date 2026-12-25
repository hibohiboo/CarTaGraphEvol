/** 旅路ボードに出す、生死判定の知らせ（#209） */
export function FateLines({ lines = [] }: { lines?: string[] | undefined }) {
  if (lines.length === 0) return null;
  return (
    <ul className="trail-cards">
      {lines.map((t, i) => (
        <li key={`${String(i)}:${t}`}>{t}</li>
      ))}
    </ul>
  );
}
