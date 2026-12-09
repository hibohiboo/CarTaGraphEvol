/** 上の帯の傷の印（#42）。負った傷は ●、残りは ○ */
export function Wounds({ hurt, limit }: { hurt: number; limit: number }) {
  return (
    <span className="wounds" aria-label={`傷 ${String(hurt)}／${String(limit)}`}>
      {'●'.repeat(Math.min(hurt, limit))}
      {'○'.repeat(Math.max(limit - hurt, 0))}
    </span>
  );
}
