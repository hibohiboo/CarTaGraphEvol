import './tabs.css';

export interface Tab<T extends string> {
  id: T;
  label: string;
}

export function Tabs<T extends string>({
  tabs,
  at,
  off,
  onPick,
}: {
  tabs: readonly Tab<T>[];
  at: T;
  /** いまは押せないタブ */
  off?: T | undefined;
  onPick: (id: T) => void;
}) {
  return (
    <div className="tabs">
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={at === id}
          disabled={off === id}
          onClick={() => {
            onPick(id);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
