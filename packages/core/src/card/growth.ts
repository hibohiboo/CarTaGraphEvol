import type { Grown, Growth, JobGrowth } from '@cartagraph/schema/game/growth.ts';
import type { Act, Card, Character, CharacterBook, Job, Made } from './types.ts';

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

/** 経験点がたまっても、上げるまでは変わらない（#454） */
const levelOf = ({ level }: Grown): number => level ?? 1;

const reached = ({ job }: Rules, grown: Grown): JobGrowth['levels'] =>
  job.levels.slice(0, levelOf(grown));

type Level = JobGrowth['levels'][number];

/** そのレベルで選べる技。any なら、前に選ばなかった技も入る */
const optionsAt = (rules: Rules, levels: Level[], at: number, known: string[]): string[] =>
  levels
    .slice(rules.job.learn === 'any' ? 0 : at, at + 1)
    .flatMap((l) => l.acts ?? [])
    .filter((id) => !known.includes(id));

/** 選ばないと覚えない技（choices）と、覚えた技。選ぶのは、低いレベルの分から */
function learnedOf(rules: Rules, grown: Grown): { known: string[]; choices: string[] } {
  const levels = reached(rules, grown);
  const picks = [...(grown.picks ?? [])];
  const known: string[] = [];
  for (const at of levels.keys()) {
    const options = optionsAt(rules, levels, at, [...known, ...(grown.gifts ?? [])]);
    const [picked] = picks;
    if (picked !== undefined && options.includes(picked)) known.push(...picks.splice(0, 1));
    else if (rules.job.learn === 'auto' || options.length < 2) known.push(...options);
    else return { known, choices: options };
  }
  return { known, choices: [] };
}

const knownOf = (rules: Rules, grown: Grown): string[] => [
  ...new Set([...learnedOf(rules, grown).known, ...(grown.gifts ?? [])]),
];

/** スロットは、レベルと同じ数 */
const slotsOf = (rules: Rules, grown: Grown): number =>
  rules.job.learn === 'none' ? 0 : levelOf(grown);

function setOf(rules: Rules, grown: Grown): string[] {
  const known = knownOf(rules, grown);
  const slots = slotsOf(rules, grown);
  if (known.length <= slots) return known;
  return (grown.set?.filter((id) => known.includes(id)) ?? known).slice(0, slots);
}

/** 覚えた技は、スロットが空いていれば入れておく */
function grow(rules: Rules, before: Grown, after: Grown): Grown {
  const had = knownOf(rules, before);
  const fresh = knownOf(rules, after).filter((id) => !had.includes(id));
  const set = [...setOf(rules, before), ...fresh].slice(0, slotsOf(rules, after));
  return { ...after, set };
}

/** 育つ冒険者は、職業の技の代わりに「たたかう」と、スロットに入れた技を持つ */
export function grownJob(book: CharacterBook, job: Job, grown: Grown): Job {
  const rules = rulesOf(book, job.id);
  const cards = [...job.cards, ...reached(rules, grown).flatMap((l) => l.card ?? [])];
  return { ...job, cards, acts: [rules.job.fight, ...setOf(rules, grown)] };
}

export interface Skills {
  level: number;
  xp: number;
  /** 次のレベルに要る、経験点の合計。いちばん上なら無い */
  next?: number;
  /** 経験点が足りていて、次のレベルに上げられる */
  ready: boolean;
  slots: number;
  fight: Act;
  set: Act[];
  /** 覚えたが、スロットに入れていない技 */
  rest: Act[];
  /** 覚えた技がスロットより多く、入れ替えられる */
  swaps: boolean;
  /** この中から1つを選ぶ技 */
  choices: Act[];
}

export function skillsOf(book: CharacterBook, ch: Character): Skills | undefined {
  if (!isGrower(ch)) return undefined;
  const rules = rulesOf(book, ch.job);
  const known = knownOf(rules, ch.grown);
  const set = setOf(rules, ch.grown);
  const { choices } = learnedOf(rules, ch.grown);
  const slots = slotsOf(rules, ch.grown);
  const level = levelOf(ch.grown);
  const next = rules.growth.xp[level];
  const actsIn = (ids: string[]) => ids.flatMap((id) => book.acts[id] ?? []);
  const [fight] = actsIn([rules.job.fight]);
  if (!fight) throw new Error(`技 "${rules.job.fight}" がありません`);
  return {
    level,
    xp: ch.grown.xp,
    ...(next === undefined ? {} : { next }),
    ready: next !== undefined && ch.grown.xp >= next,
    slots,
    fight,
    set: actsIn(set),
    rest: actsIn(known.filter((id) => !set.includes(id))),
    swaps: known.length > slots && slots > 0,
    choices: actsIn(choices),
  };
}

const withGrown = <T extends Character>(ch: T, change: (g: Grown) => Grown): T =>
  isGrower(ch) ? { ...ch, grown: change(ch.grown) } : ch;

function grew<T extends Character>(book: CharacterBook, ch: T, change: (g: Grown) => Grown): T {
  if (!isGrower(ch)) return ch;
  const rules = rulesOf(book, ch.job);
  return withGrown(ch, (g) => grow(rules, g, change(g)));
}

export const gainXp = <T extends Character>(ch: T, points: number): T =>
  withGrown(ch, (g) => ({ ...g, xp: g.xp + points }));

/** 選べる技でなければ、何も変わらない */
export const pickSkill = <T extends Character>(book: CharacterBook, ch: T, id: string): T =>
  skillsOf(book, ch)?.choices.some((a) => a.id === id)
    ? grew(book, ch, (g) => ({ ...g, picks: [...(g.picks ?? []), id] }))
    : ch;

/** 選ぶ技が残っていれば、並びのはじめのものを選ぶ */
export function pickRest<T extends Character>(book: CharacterBook, ch: T): T {
  const first = skillsOf(book, ch)?.choices[0];
  return first ? pickRest(book, pickSkill(book, ch, first.id)) : ch;
}

/** スロットに入れるか、外す。空きが無ければ、入れない */
export function toggleSkill<T extends Character>(book: CharacterBook, ch: T, id: string): T {
  const skills = skillsOf(book, ch);
  if (!skills?.swaps) return ch;
  const set = skills.set.map((a) => a.id);
  if (set.includes(id)) return withGrown(ch, (g) => ({ ...g, set: set.filter((x) => x !== id) }));
  if (set.length >= skills.slots || !skills.rest.some((a) => a.id === id)) return ch;
  return withGrown(ch, (g) => ({ ...g, set: [...set, id] }));
}

/** GM モードで、育ったあとの手触りを試す。レベルは1から上げ直す */
export const withXp = <T extends Character>(ch: T, xp: number): T => withGrown(ch, () => ({ xp }));

/** 選ぶ技が残ったままの、そのレベルの姿 */
export const atLevel = <T extends Character>(book: CharacterBook, ch: T, level: number): T =>
  withGrown(ch, () => ({ xp: book.growth?.xp[level - 1] ?? 0, level }));

/** 次のレベルに上げると、手に入るカード */
export interface NextLevel {
  level: number;
  /** 冒険者デッキに入るカード */
  card?: Card;
  /** 選ばずに覚える技 */
  learned: Act[];
  /** この中から1つを選ぶ技 */
  choices: Act[];
}

const oneUp = <T extends Character>(book: CharacterBook, ch: T): T =>
  grew(book, ch, (g) => ({ ...g, level: levelOf(g) + 1 }));

/** 経験点が足りなければ無い */
export function nextLevelOf(book: CharacterBook, ch: Character): NextLevel | undefined {
  const was = skillsOf(book, ch);
  const now = skillsOf(book, oneUp(book, ch));
  if (!was?.ready || !now || !isGrower(ch)) return undefined;
  // スロットに入りきらない技も、覚えた技に数える
  const had = [...was.set, ...was.rest].map((a) => a.id);
  const card = book.cards[rulesOf(book, ch.job).job.levels[was.level]?.card ?? ''];
  return {
    level: now.level,
    ...(card ? { card } : {}),
    learned: [...now.set, ...now.rest].filter((a) => !had.includes(a.id)),
    choices: now.choices,
  };
}

/** レベルを1つ上げる。技を選ぶレベルでは、選んだ技が要る。上げられなければ、何も変わらない */
export function raiseLevel<T extends Character>(book: CharacterBook, ch: T, skill?: string): T {
  if (!skillsOf(book, ch)?.ready) return ch;
  const up = oneUp(book, ch);
  const done = skill === undefined ? up : pickSkill(book, up, skill);
  return skillsOf(book, done)?.choices.length === 0 ? done : ch;
}
