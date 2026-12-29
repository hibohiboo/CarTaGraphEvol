import { EquipCard } from '../card/EquipCard.tsx';
import { canEquip, isEquipped, type Equip } from '@cartagraph/core/game/party/gear.ts';

/** 渡さなければ、見せるだけ */
export interface GearControl {
  onToggle: (id: string, on: boolean) => void;
  locked?: boolean;
  note?: string;
}

export function GearList({ gear, control }: { gear: Equip[]; control?: GearControl }) {
  const button = (g: Equip) => {
    if (!control) return null;
    const on = !isEquipped(g);
    const ok = !control.locked && (!on || canEquip(gear, g));
    return (
      <button
        type="button"
        className="secondary"
        disabled={!ok}
        onClick={() => {
          control.onToggle(g.id, on);
        }}
      >
        {on ? '装備する' : '袋にしまう'}
      </button>
    );
  };
  const row = (list: Equip[]) =>
    list.length > 0 ? (
      <div className="hand gear">
        {list.map((g) => (
          <div key={g.id} className="gear-item">
            <EquipCard equip={g} />
            {button(g)}
          </div>
        ))}
      </div>
    ) : (
      <p className="license-none">無い</p>
    );
  return (
    <>
      <p className="lbl">装備</p>
      {control?.note ? <p className="license-none">{control.note}</p> : null}
      {row(gear.filter(isEquipped))}
      <p className="lbl">袋</p>
      {row(gear.filter((g) => !isEquipped(g)))}
    </>
  );
}
