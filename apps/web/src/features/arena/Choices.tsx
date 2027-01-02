interface Item {
  key: string;
  text: string;
  sub?: string;
  on: boolean;
  onPick: () => void;
}

export function Choices({ label, items, wide }: { label: string; items: Item[]; wide?: boolean }) {
  return (
    <fieldset className={wide ? 'choices is-wide' : 'choices'}>
      <legend>{label}</legend>
      {items.map(({ key, text, sub, on, onPick }) => (
        <button key={key} type="button" className="secondary" aria-pressed={on} onClick={onPick}>
          {text}
          {sub ? <small>{sub}</small> : null}
        </button>
      ))}
    </fieldset>
  );
}
