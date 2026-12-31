import type { Grown, Growth, JobGrowth } from '@cartagraph/schema/game/growth.ts';
import type { Act, Character, CharacterBook, Job, Made } from './types.ts';

export type { Grown };

/** 育つ冒険者。いまはベルハイムの四人だけ（決定 0080） */
type Grower = Made & { grown: Grown; job: string };

export const isGrower = (ch: Character): ch is Grower =>
  'grown' in ch && ch.grown !== undefined && ch.job !== undefined;

interface Rules {
  growth: Growth;
  job: JobGrowth;
}

function rulesOf({ growth }: CharacterBook, id: string): Rules {
  const job = growth?.jobs[id];
  if (!growth || !job) throw new Error(`職業 "${id}" の育ち方がありません`);
  return { growth, job };
}

export const levelAt = ({ xp }: Growth, points: number): number =>
  Math.max(xp.filter((need) => need <= points).length, 1);

const reached = ({ growth, job }: Rules, { xp }: Grown): JobGrowth['levels'] =>
  job.levels.slice(0, levelAt(growth, xp));

/** スロットは、レベルと同じ数 */
const slotsOf = (rules: Rules, grown: Grown): number => reached(rules, grown).length;

/** 選ばないと覚えない技（choices）と、そのまま覚える技 */
function learnedOf(rules: Rules, grown: Grown): { known: string[]; choices: string[] } {
  const known: string[] = [];
  let choices: string[] = [];
  for (const { acts = [] } of reached(rules, grown)) {
    const picked = acts.filter((id) => grown.picks?.includes(id));
    if (rules.job.learn !== 'one' || acts.length < 2) known.push(...acts);
    else if (picked.length > 0) known.push(...picked);
    else if (choices.length === 0) choices = acts;
  }
  return { known, choices };
}

const setOf = (rules: Rules, grown: Grown): string[] => {
  const { known } = learnedOf(rules, grown);
  if (rules.job.learn !== 'swap') return known;
  const set = grown.set?.filter((id) => known.includes(id)) ?? known;
  return set.slice(0, slotsOf(rules, grown));
};

/** 育つ冒険者は、職業の技の代わりに「たたかう」と、スロットに入れた技を持つ */
export function grownJob(book: CharacterBook, job: Job, grown: Grown): Job {
  const rules = rulesOf(book, job.id);
  const hp = reached(rules, grown).reduce((n, l) => n + (l.hp ?? 0), job.hp);
  return { ...job, hp, acts: [rules.job.fight, ...setOf(rules, grown)] };
}

export interface Skills {
  level: number;
  xp: number;
  /** 次のレベルになる、経験点の合計。いちばん上なら無い */
  next?: number;
  slots: number;
  fight: Act;
  set: Act[];
  /** 覚えたが、スロットに入れていない技 */
  rest: Act[];
  /** どちらか1つを選ぶ技 */
  choices: Act[];
  swaps: boolean;
}

export function skillsOf(book: CharacterBook, ch: Character): Skills | undefined {
  if (!isGrower(ch)) return undefined;
  const rules = rulesOf(book, ch.job);
  const { known, choices } = learnedOf(rules, ch.grown);
  const set = setOf(rules, ch.grown);
  const level = levelAt(rules.growth, ch.grown.xp);
  const next = rules.growth.xp[level];
  const actsIn = (ids: string[]) => ids.flatMap((id) => book.acts[id] ?? []);
  const [fight] = actsIn([rules.job.fight]);
  if (!fight) throw new Error(`技 "${rules.job.fight}" がありません`);
  return {
    level,
    xp: ch.grown.xp,
    ...(next === undefined ? {} : { next }),
    slots: rules.job.learn === 'none' ? 0 : slotsOf(rules, ch.grown),
    fight,
    set: actsIn(set),
    rest: actsIn(known.filter((id) => !set.includes(id))),
    choices: actsIn(choices),
    swaps: rules.job.learn === 'swap',
  };
}

const withGrown = <T extends Character>(ch: T, change: (g: Grown) => Grown): T =>
  isGrower(ch) ? { ...ch, grown: change(ch.grown) } : ch;

/** 増えたスロットには、新しく覚えた技から入れておく */
export function gainXp<T extends Character>(book: CharacterBook, ch: T, points: number): T {
  if (!isGrower(ch)) return ch;
  const rules = rulesOf(book, ch.job);
  const grown = { ...ch.grown, xp: ch.grown.xp + points };
  if (rules.job.learn !== 'swap') return { ...ch, grown };
  const before = setOf(rules, ch.grown);
  const { known } = learnedOf(rules, grown);
  const fresh = known.filter((id) => !learnedOf(rules, ch.grown).known.includes(id));
  return { ...ch, grown: { ...grown, set: [...before, ...fresh].slice(0, slotsOf(rules, grown)) } };
}

/** 選べる技でなければ、何も変わらない */
export const pickSkill = <T extends Character>(book: CharacterBook, ch: T, id: string): T =>
  skillsOf(book, ch)?.choices.some((a) => a.id === id)
    ? withGrown(ch, (g) => ({ ...g, picks: [...(g.picks ?? []), id] }))
    : ch;

/** スロットに入れるか、外す。空きが無ければ、入れない */
export function toggleSkill<T extends Character>(book: CharacterBook, ch: T, id: string): T {
  const skills = skillsOf(book, ch);
  if (!skills?.swaps) return ch;
  const set = skills.set.map((a) => a.id);
  if (set.includes(id)) return withGrown(ch, (g) => ({ ...g, set: set.filter((x) => x !== id) }));
  if (set.length >= skills.slots || !skills.rest.some((a) => a.id === id)) return ch;
  return withGrown(ch, (g) => ({ ...g, set: [...set, id] }));
}

/** GM モードで、育ったあとの手触りを試す */
export const atLevel = <T extends Character>(book: CharacterBook, ch: T, level: number): T =>
  withGrown(ch, () => ({ xp: book.growth?.xp[level - 1] ?? 0 }));

/** レベルが上がった人の、増えたもの */
export interface Rise {
  who: string;
  name: string;
  level: number;
  hp: number;
  learned: Act[];
  swaps: boolean;
}

export function riseOf(book: CharacterBook, before: Character, after: Character): Rise | undefined {
  const was = skillsOf(book, before);
  const now = skillsOf(book, after);
  if (!was || !now || now.level === was.level || !after.id || !isGrower(after)) return undefined;
  const had = [...was.set, ...was.rest].map((a) => a.id);
  const { levels } = rulesOf(book, after.job).job;
  return {
    who: after.id,
    name: after.name,
    level: now.level,
    hp: levels.slice(was.level, now.level).reduce((n, l) => n + (l.hp ?? 0), 0),
    learned: [...now.set, ...now.rest].filter((a) => !had.includes(a.id)),
    swaps: now.swaps,
  };
}
