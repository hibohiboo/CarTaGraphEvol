import { useState } from 'react';

/** 消している途中の空や、範囲の外の数は、onChange に渡さない。渡すと、シナリオとして読めない中身が残る */
export function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max?: number | undefined;
  onChange: (n: number) => void;
}) {
  const [typed, setTyped] = useState<string>();
  return (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={typed ?? value}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          setTyped(e.target.value);
          if (Number.isInteger(n) && n >= min && (max === undefined || n <= max)) onChange(n);
        }}
        onBlur={() => {
          setTyped(undefined);
        }}
      />
    </label>
  );
}
