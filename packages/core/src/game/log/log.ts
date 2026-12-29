import type { Card, CharacterBook } from '../../card/types.ts';
import { messagesOf, showsSituation, type Message } from '../messages.ts';
import { BATTLE_START, currentBeat, type Footprint, type Play } from '../play.ts';
import { stepsOf } from '../trail.ts';

export interface LogLine extends Omit<Message, 'kind'> {
  /** put は、出したカード */
  kind: Message['kind'] | 'put';
}

export interface LogScene {
  title: string;
  lines: LogLine[];
}

const proseOf = (p: Play, key: 'text' | 'situation'): LogLine[] =>
  (currentBeat(p)[key] ?? []).map((text, i) => ({
    kind: 'line',
    text,
    path: ['beats', p.beatId, key, i],
  }));

const cardLine = ({ name }: Card, by: string | undefined): LogLine => ({
  kind: 'put',
  text: by ? `${name}（${by}）` : name,
});

/** 戦闘の技・生死判定・装備の付け外しは、だれが何をしたかが、知らせの文に出る */
function putOf(p: Play, { last }: Play, { card, equip }: Footprint): LogLine[] {
  if (p.battle || p.trial || equip) return [];
  const roll = last?.roll;
  const dice = roll?.dice.map(String).join('＋') ?? '';
  return [
    cardLine(card, last?.by),
    ...(roll
      ? [{ kind: 'note' as const, text: `判定：出目 ${dice}、${roll.ok ? '成功' : '失敗'}` }]
      : []),
  ];
}

/** 状況は、カードを出すたびに同じ文が出るので、1つのシーンに1度だけ載せる */
function addSituation(scene: LogScene, p: Play): void {
  const fresh = proseOf(p, 'situation');
  const has = scene.lines.some((l) => l.path?.includes('situation'));
  if (!has && !p.battle && !p.trial && showsSituation(p)) scene.lines.push(...fresh);
}

function dealtOf(p: Play): LogLine[] {
  const cards = (currentBeat(p).deal ?? []).map((d) => `「${d.card.name}」（${d.group}）`);
  return cards.length > 0 ? [{ kind: 'note', text: `受け取ったカード：${cards.join('・')}` }] : [];
}

function enter(p: Play, notices: LogLine[]): LogScene {
  const scene: LogScene = {
    title: currentBeat(p).title,
    lines: [...proseOf(p, 'text'), ...dealtOf(p), ...notices],
  };
  addSituation(scene, p);
  return scene;
}

/** 遊び始めてからいままでに出た文を、シーンごとに並べる（#330）。足跡をなぞって作る */
export function logOf(play: Play, book: CharacterBook): LogScene[] {
  const [start, ...steps] = stepsOf(play, book);
  if (!start) return [];
  let p = start;
  let scene = enter(p, messagesOf(p));
  const scenes = [scene];
  play.footprints.forEach((f, i) => {
    const next = steps[i];
    if (!next) return;
    const messages = messagesOf(next);
    const moved = next.beatId !== p.beatId;
    // 移った先で戦闘が始まったら、始まりの知らせからあとは次のシーンのもの
    const battle = moved ? messages.findIndex((m) => m.text === BATTLE_START) : -1;
    const cut = battle < 0 ? messages.length : battle;
    scene.lines.push(...putOf(p, next, f), ...messages.slice(0, cut));
    if (moved) {
      scene = enter(next, messages.slice(cut));
      scenes.push(scene);
    } else addSituation(scene, next);
    p = next;
  });
  // GM が、いまいるシーンの題を直したら、すぐに合わせる（#340）
  scene.title = currentBeat(play).title;
  return scenes;
}
