/** 何も選ばないことができる選択欄 */
export function CardSelect({
  label,
  none,
  items,
  value,
  onChange,
}: {
  label: string;
  /** 選ばないときのことば */
  none: string;
  items: { id: string; name: string }[];
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}) {
  return (
    <label>
      {label}
      <select
        value={value ?? ''}
        onChange={(e) => {
          onChange(e.target.value || undefined);
        }}
      >
        <option value="">{none}</option>
        {items.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
