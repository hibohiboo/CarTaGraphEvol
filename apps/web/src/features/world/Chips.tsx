/** 1つ選ぶ、丸いボタンの並び。選んだものをもう一度押すと、やめる（undefined を渡す） */
export function Chips<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  /** 何を選ぶ並びか（読み上げ用） */
  label: string;
  items: { id: T; name: string }[];
  value: T | undefined;
  onChange: (id: T | undefined) => void;
}) {
  return (
    <fieldset className="world-chips" aria-label={label}>
      {items.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => {
            onChange(id === value ? undefined : id);
          }}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}
