import type { Act } from '@cartagraph/core/card/types.ts';
import type { Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { spentFor } from '@cartagraph/core/game/battle/effects.ts';
import { Marks } from '../../../../components/card/Marks.tsx';
import { actNotes, countLabel } from '../../../../components/skill/act-note.ts';
import type { Mark } from './marks.ts';

const SPENT = {
  round: 'このラウンドは、もう使えない',
  battle: 'この戦闘では、もう使えない',
};

/** 説明の区切り。画面では、ここでだけ折り返す */
export const SPLIT = '　';

/** 使いきった技は、卓でカードを倒すように、横に向ける（#462） */
export function SkillRow({
  f,
  acts,
  asked,
  onAsk,
}: {
  f: Fighter;
  acts: Act[];
  asked: string | undefined;
  onAsk: (m: Mark) => void;
}) {
  return (
    <ul className="skill-row">
      {acts.map((a) => {
        // 倒れた人の使った回数は、ラウンドが変わっても戻らない
        const spent = f.hp > 0 ? spentFor(f, a) : undefined;
        const means = [countLabel(a), ...actNotes(a), ...(spent ? [SPENT[spent]] : [])].join(SPLIT);
        return (
          <li key={a.id} className={spent && 'spent'}>
            <button
              type="button"
              className={`k-${a.kind}`}
              aria-label={spent ? `${a.name}（${SPENT[spent]}）` : a.name}
              aria-pressed={asked === means}
              onClick={() => {
                onAsk({ text: a.name, means });
              }}
            >
              <Marks kind={a.kind} mark={undefined} feature={undefined} />
              {a.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
