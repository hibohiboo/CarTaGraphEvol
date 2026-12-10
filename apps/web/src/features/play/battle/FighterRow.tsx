import type { Fighter } from '@cartagraph/core/game/battle.ts';

/** 戦う者の1行（#104）：名前・HP の棒・HP と残りのカウント。かばっていれば、そう書く（#109） */
export function FighterRow({ f }: { f: Fighter }) {
  return (
    <>
      <span className="who">
        {f.name}
        {f.guarding ? '（かばう）' : null}
      </span>
      <span className="hp-bar" aria-hidden>
        <span style={{ width: `${String((f.hp / f.maxHp) * 100)}%` }} />
      </span>
      <span className="nums">
        HP {f.hp}／{f.maxHp}　カウント {Math.max(f.count, 0)}
      </span>
    </>
  );
}
