import { nextMoveOf, type Fighter } from '@cartagraph/core/game/battle/battle.ts';
import { guardOf } from '@cartagraph/core/game/battle/effects.ts';

/** 数字は見せず、カードは色だけ、大きいカードは言葉で伝える（#115・#462） */
export function foeState(f: Fighter): { label: string; tone: string } {
  const rate = f.hp / f.maxHp;
  if (f.hp <= 0) return { label: '倒れた', tone: 'down' };
  if (rate <= 0.25) return { label: '虫の息', tone: 'low' };
  if (rate <= 0.5) return { label: '傷が深い', tone: 'mid' };
  if (rate < 1) return { label: '傷を負った', tone: 'high' };
  return { label: '無傷', tone: 'full' };
}

/** 次に来る大技。予告のある技だけを出す（#455） */
export const comingOf = (f: Fighter): string | undefined => {
  const next = f.side === 'foe' && f.hp > 0 && f.done ? nextMoveOf(f) : undefined;
  return next?.sign && next.name;
};

export interface Mark {
  text: string;
  means: string;
}

const luring = (f: Fighter): boolean => Boolean(f.guarding && !f.ward && !f.dodging);

/** 敵の守りは、技を選ぶのに要るので、数で見せる（#416） */
export function marksOf(f: Fighter): Mark[] {
  if (f.hp <= 0) return [];
  const foe = f.side === 'foe';
  const guard = guardOf(f);
  const marks: [unknown, string, string][] = [
    [foe && guard > 0, `守り${String(guard)}`, `受けるダメージが${String(guard)}減る`],
    [foe && f.armor && guard === 0, '守りなし', 'このラウンドは、ダメージがそのまま通る'],
    [f.blinded, '目くらみ', '次の攻撃が外れる'],
    [foe && f.hindered && !f.blinded, 'くずれ', 'このラウンドは、もう足止めも目くらましも効かない'],
    [f.ward, '引きつけ', `敵に狙われ、次のダメージが${String(f.ward ?? 0)}減る`],
    [f.dodging, '見切り', '敵に狙われ、次の攻撃をかわす'],
    [luring(f), f.side === 'pc' ? '引きつけ' : 'かばう', '敵に狙われる'],
  ];
  return marks.flatMap(([on, text, means]) => (on ? [{ text, means }] : []));
}
