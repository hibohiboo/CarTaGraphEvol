import { NATURE_WORD } from '../../scenario/natures.ts';
import { DEALT_LABEL } from '../../scenario/dealt.ts';
import type { Card } from '../../card/types.ts';
import type { Beat } from '../../scenario/types.ts';
import { isSituationShown, messagesIn, type Message } from './messages.ts';
import { currentBeat, type Play } from '../play.ts';
import type { Footprint, Last, Result } from './footprint.ts';

export interface LogLine extends Omit<Message, 'kind'> {
  /** put は、出したカード */
  kind: Message['kind'] | 'put';
}

export interface LogScene {
  title: string;
  lines: LogLine[];
}

type Entered = Extract<Result, { type: 'enter' }>;

const proseOf = (beatId: string, beat: Beat, key: 'text' | 'situation'): LogLine[] =>
  (beat[key] ?? []).map((text, i) => ({ kind: 'line', text, path: ['beats', beatId, key, i] }));

const dealtOf = ({ beat }: Entered): LogLine[] => {
  const cards = (beat.deal ?? []).map((d) => `「${d.card.name}」（${d.group}）`);
  return cards.length > 0 ? [{ kind: 'note', text: `${DEALT_LABEL}：${cards.join('・')}` }] : [];
};

const nameWith = ({ name }: Card, by: string | undefined): string =>
  by ? `${name}（${by}）` : name;

/** 戦闘の行動・生死判定・装備の付け外しは、だれが何をしたかが、知らせの文に出る */
function putOf({ card, by, roll }: Last): LogLine[] {
  const put: LogLine = { kind: 'put', text: nameWith(card, by) };
  if (!roll) return [put];
  const text = `判定：出目 ${roll.dice.map(String).join('＋')}、${roll.ok ? '成功' : '失敗'}`;
  return [put, { kind: 'note', text }];
}

const linesOf = (r: Result): LogLine[] => [
  ...(r.type === 'card' ? putOf(r.last) : []),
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
  lines: [
    ...proseOf(at.beatId, at.beat, 'text').map((l) => ({
      ...l,
      text: l.text.replaceAll(NATURE_WORD, at.word),
    })),
    ...dealtOf(at),
  ],
});

function tellSituation(v: Visit, beat: Beat, entered: boolean): void {
  if (v.told || !isSituationShown(beat, entered)) return;
  v.lines.push(...proseOf(v.at.beatId, beat, 'situation'));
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
  return visits.map(({ title, lines }) => ({ title, lines }));
}
