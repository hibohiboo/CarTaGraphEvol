import { fillWords } from '../../scenario/natures.ts';
import type { Beat } from '../../scenario/types.ts';
import { absentOf } from '../party/split.ts';
import { isHeard, isSituationShown, messagesIn, showsSituation, type Message } from './messages.ts';
import { currentBeat, type Play } from '../play.ts';
import type { Footprint, Last, Result } from './footprint.ts';

export interface LogLine extends Omit<Message, 'kind'> {
  /** put は、出したカード */
  kind: Message['kind'] | 'put';
  /** 出したカードの文 */
  more?: string;
  /** パーティーで遊ぶとき、カードを出した人 */
  by?: string;
}

export interface LogScene {
  title: string;
  place?: string;
  lines: LogLine[];
}

type Entered = Extract<Result, { type: 'enter' }>;

const proseOf = (
  { beatId, absent }: Pick<Entered, 'beatId' | 'absent'>,
  beat: Beat,
  key: 'text' | 'situation',
): LogLine[] =>
  (beat[key] ?? [])
    .map((text, i): LogLine => ({ kind: 'line', text, path: ['beats', beatId, key, i] }))
    .filter((l) => isHeard(l.text, absent));

/** 戦闘の行動・生死判定・装備の付け外しは、だれが何をしたかが、知らせの文に出る */
function putOf({ card, by, roll }: Last): LogLine[] {
  const put: LogLine = {
    kind: 'put',
    text: card.name,
    more: card.text,
    ...(by ? { by } : {}),
  };
  if (!roll) return [put];
  const text = `判定：出目 ${roll.dice.map(String).join('＋')}、${roll.ok ? '成功' : '失敗'}`;
  return [put, { kind: 'note', text }];
}

const linesOf = (r: Result): LogLine[] => [
  ...(r.type === 'card' ? putOf(r.last) : []),
  ...(r.type === 'notice' && r.roll ? [{ kind: 'note', text: r.roll } as const] : []),
  ...messagesIn([r]),
];

/** 状況は、カードを出すたびに同じ文が出るので、1つのシーンに1度だけ載せる */
interface Visit extends LogScene {
  at: Entered;
  told?: boolean;
}

const visit = (at: Entered): Visit => ({
  at,
  title: at.beat.title,
  ...(at.place === undefined ? {} : { place: at.place }),
  lines: proseOf(at, at.beat, 'text').map((l) => ({
    ...l,
    text: fillWords(l.text, at.words),
  })),
});

function tellSituation(v: Visit, beat: Beat, entered: boolean): void {
  if (v.told || !isSituationShown(beat, entered)) return;
  v.lines.push(...proseOf(v.at, beat, 'situation'));
  v.told = true;
}

/** next は、この足跡のあとにいたところ */
function follow(visits: Visit[], { beat, results }: Footprint, next: Footprint['in']): void {
  for (const r of results) {
    if (r.type === 'enter') visits.push(visit(r));
    else visits.at(-1)?.lines.push(...linesOf(r));
  }
  const here = visits.at(-1);
  if (!here || next !== 'scene') return;
  const entered = results.some((r) => r.type === 'enter');
  tellSituation(here, entered ? here.at.beat : beat, entered);
}

/** 遊び始めてからいままでに出た文を、シーンごとに並べる（#330） */
export function logOf(play: Play): LogScene[] {
  const visits: Visit[] = [];
  for (const [i, f] of play.footprints.entries())
    follow(visits, f, play.footprints[i + 1]?.in ?? play.now.in);
  // GM が、いまいるシーンの題を直したら、すぐに合わせる（#340）
  const last = visits.at(-1);
  if (last) last.title = currentBeat(play).title;
  return visits.map(({ title, place, lines }) => ({
    title,
    ...(place === undefined ? {} : { place }),
    lines,
  }));
}

/** いまいるシーンのやりとり。いまの状況は、手札のすぐ上に来るように、いつも最後に置く（#392） */
export function sceneLogOf(play: Play): LogLine[] {
  const at = { beatId: play.beatId, absent: absentOf(play) };
  const beat = currentBeat(play);
  const results = play.footprints.flatMap((f) => f.results);
  const entered = results.findLastIndex((r) => r.type === 'enter');
  return [
    ...proseOf(at, beat, 'text'),
    ...results.slice(entered + 1).flatMap(linesOf),
    ...(showsSituation(play) ? proseOf(at, beat, 'situation') : []),
  ];
}
