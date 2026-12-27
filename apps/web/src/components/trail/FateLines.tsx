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
