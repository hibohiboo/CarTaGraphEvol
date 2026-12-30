import type { Kind } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

export function KindField({
  label,
  kind,
  onChange,
}: {
  label: string;
  kind: Kind;
  onChange: (kind: Kind) => void;
}) {
  return (
    <label>
      {label}
      <select
        value={kind}
        onChange={(e) => {
          onChange(KINDS.find((k) => k === e.target.value) ?? kind);
        }}
      >
        {KINDS.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  );
}
