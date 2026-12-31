import type { CharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Outcome, Roll, Scenario } from '@cartagraph/schema/game/scenario.ts';

type Beat = Scenario['beats'][string];
type SceneCard = Beat['sceneCards'][number];
type PlainOutcome = Roll['failure'];

interface Names {
  scenes: Map<string, string>;
  cards: Map<string, string>;
}

/** はじめて遊ぶ人に見える文だけを書き出す。aim などを混ぜると、読み手が答えを知ってしまう */
export function storyText(scenario: Scenario, book: CharacterBook): string {
  const names = namesOf(scenario, book);
  const text = [
    `# ${scenario.title}`,
    `依頼のカード：${scenario.summary}`,
    ...limitLines(scenario, names),
    ...Object.values(scenario.companions ?? {}).map((c) => `仲間のカード：${c.name}　${c.text}`),
    ...Object.values(scenario.beats).flatMap((beat) => ['', ...beatLines(beat, names)]),
    '',
  ].join('\n');
  return text
    .replaceAll('{名前}', book.names[0] ?? '')
    .replaceAll('{生まれ}', book.child.origin.name)
    .replaceAll('{職業}', book.child.job.name);
}

function limitLines({ limit }: Scenario, { scenes }: Names): string[] {
  const ends = [
    ['全員が倒れる', limit?.to],
    ['倒れて、だれか亡くなる', limit?.dead],
    ['倒れて、全員が亡くなる', limit?.wiped],
  ];
  return ends.flatMap(([how, to]) => (to ? [`［${how ?? ''}］→「${scenes.get(to) ?? to}」`] : []));
}

function namesOf(scenario: Scenario, book: CharacterBook): Names {
  const beats = Object.values(scenario.beats);
  const outcomes = beats.flatMap((b) => [
    ...b.sceneCards.map((c) => c.outcome),
    ...Object.values(b.byCard),
    ...Object.values(b.byKind),
  ]);
  const dealt = [
    ...beats.flatMap((b) => b.deal ?? []),
    ...outcomes.flatMap((o) => [...(o.gain ?? []), ...(o.roll?.failure.gain ?? [])]),
  ];
  return {
    scenes: new Map(Object.entries(scenario.beats).map(([id, b]) => [id, b.title])),
    cards: new Map(
      [...Object.values(book.cards), ...dealt.map((d) => d.card)].map((c) => [c.id, c.name]),
    ),
  };
}

function beatLines(beat: Beat, names: Names): string[] {
  return [
    `## シーン「${beat.title}」`,
    ...(beat.group === undefined
      ? []
      : ['（二手に分かれている。台詞は、4人のうち、この組にいる人の分だけが出る）']),
    ...(beat.field ?? []).map((f) => `（場のカード：${f.name}　${f.text}）`),
    ...beat.text.flatMap((t) => withNature(t, beat)),
    ...(beat.deal ?? []).map(
      (d) => `（手札や冒険者証に入るカード：${d.card.name}　${d.card.text}）`,
    ),
    ...(beat.situation ?? []).map((t) => `  ［カードを選ぶ間、見えている文］${t}`),
    ...battleLines(beat, names),
    ...splitLines(beat, names),
    ...beat.sceneCards.flatMap((c) => [
      `  ◆選べる行動「${c.card.name}」${c.card.text}${conditionOf(c, beat)}`,
      ...rolledLines(c.outcome, names),
    ]),
    ...Object.entries(beat.byCard).flatMap(([id, outcome]) => [
      `  ◆「${names.cards.get(id) ?? id}」のカードを出す`,
      ...rolledLines(outcome, names),
    ]),
    ...Object.entries(beat.byKind).flatMap(([kind, outcome]) => [
      `  ◆手札の「${kind}」のカードを出す`,
      ...rolledLines(outcome, names),
    ]),
  ];
}

const swap = (text: string, word: string, values: string[]): string[] => {
  const [first, ...others] = values;
  if (first === undefined || !text.includes(word)) return [`  ${text}`];
  return [
    `  ${text.replaceAll(word, first)}`,
    `  （「${first}」は、遊び方によって変わる：${others.join('／')}）`,
  ];
};

const REASONS =
  '（ここに、これまでに見つけた思い出のカードの文が、1行に1つ、3つまで入る。例：——トトのとなりに座って、自分もこわいと言った。）';

function withNature(text: string, beat: Beat): string[] {
  if (text.includes('{二つ名}')) return swap(text, '{二つ名}', Object.values(beat.epithets ?? {}));
  return swap(
    text.replaceAll('{思い出}', REASONS),
    '{ひとこと}',
    Object.values(beat.byNature ?? {}),
  );
}

function whenNotes({ lead, kept, here, has, lacks }: NonNullable<SceneCard['when']>): string[] {
  const notes: [unknown, string][] = [
    [lead, '（この枠の行動は、それまでに選んだ行動によって、2枚だけ出る）'],
    [kept, '（前の話で選んだ行動によって出る）'],
    [here, `（${here?.join('と') ?? ''}がいるときだけ出る）`],
    [has ?? lacks, '（持っているカードや、はじめに選んだ特徴によって出る）'],
  ];
  return notes.flatMap(([on, text]) => (on ? [text] : []));
}

function conditionOf(card: SceneCard, beat: Beat): string {
  const first = beat.sceneCards.find((c) => c.card.id === card.after);
  return [
    ...(first ? [`（「${first.card.name}」のあとに出る）`] : []),
    ...whenNotes(card.when ?? {}),
  ].join('');
}

function splitLines({ split }: Beat, { scenes, cards }: Names): string[] {
  if (!split) return [];
  return [
    `  ◆${split.ask}（残りの人は、もう1つの組になる）`,
    ...split.groups.map(({ label, place, holds = [] }) => {
      const held = holds.map((id) => `「${cards.get(id) ?? id}」`).join('');
      return `    ［組］${label}（場所：${place}${held ? `　持っていく物：${held}` : ''}）`;
    }),
    `    → 「${scenes.get(split.to) ?? split.to}」へ`,
  ];
}

function battleLines({ battle }: Beat, { scenes }: Names): string[] {
  if (!battle) return [];
  const ends = [
    ['勝つ', battle.win],
    ['負ける', battle.lose],
    ['逃げる', battle.flee],
    ['だれか亡くなって勝つ', battle.dead?.win],
    ['だれか亡くなって負ける', battle.dead?.lose],
    ['だれか亡くなって逃げる', battle.dead?.flee],
    ['全員が亡くなる', battle.wiped],
  ].flatMap(([how, to]) => (to ? [`${how ?? ''}→「${scenes.get(to) ?? to}」`] : []));
  return [
    ...battle.foes.map((f) => `  ［戦う相手］${f.name}：${f.moves.map((m) => m.name).join('・')}`),
    `  ［戦いの終わり］${ends.join('　')}`,
  ];
}

function rolledLines(outcome: Outcome, names: Names): string[] {
  if (!outcome.roll) return outcomeLines(outcome, names);
  return [
    '    ［さいころで成功］',
    ...outcomeLines(outcome, names),
    '    ［さいころで失敗］',
    ...outcomeLines(outcome.roll.failure, names),
  ];
}

function outcomeLines(outcome: PlainOutcome, { scenes }: Names): string[] {
  const to = outcome.to;
  return [
    ...outcome.text.map((t) => `    ${t}`),
    ...(outcome.gain ?? []).map((g) => `    （手に入れたカード：${g.card.name}　${g.card.text}）`),
    ...(outcome.equip ?? []).map((e) => `    （手に入れた装備：${e.name}　${e.text}）`),
    ...(outcome.flip ?? []).map((f) => `    （場のカードが裏返る：${f.name}　${f.text}）`),
    ...(outcome.keepsake ?? []).map((k) => `    （思い出のカード：${k.name}　${k.text}）`),
    to ? `    → 「${scenes.get(to) ?? to}」へ` : '    → このシーンにとどまる',
  ];
}
