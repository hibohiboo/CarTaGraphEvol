import type { FormContext } from './context.ts';

/** 選択肢に無い id は、そのまま残す */
export function LoseField({
  lose,
  ctx,
  onChange,
}: {
  lose: string[];
  ctx: FormContext;
  onChange: (lose: string[]) => void;
}) {
  if (ctx.held.length === 0) return null;
  return (
    <fieldset className="part">
      <legend>失うカード</legend>
      {ctx.held.map((h) => (
        <label key={h.key} className="check">
          <input
            type="checkbox"
            checked={lose.includes(h.key)}
            onChange={(e) => {
              onChange(e.target.checked ? [...lose, h.key] : lose.filter((x) => x !== h.key));
            }}
          />
          {h.label}
        </label>
      ))}
    </fieldset>
  );
}
