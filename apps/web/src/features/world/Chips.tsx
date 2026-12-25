/** 押して選ぶ、丸いボタンの並び。選んだものをもう一度押すと、やめる */
export function Chips<T extends string>({
  label,
  items,
  chosen,
  onChange,
}: {
  /** 何を選ぶ並びか（読み上げ用） */
  label: string;
  items: { id: T; name: string }[];
  chosen: T[];
  /** on は、押したあとに選んでいるか */
  onChange: (id: T, on: boolean) => void;
}) {
  return (
    <fieldset className="world-chips" aria-label={label}>
      {items.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={chosen.includes(id)}
          onClick={() => {
            onChange(id, !chosen.includes(id));
          }}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}
