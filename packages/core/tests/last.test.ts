import { describe, expect, it } from 'vitest';
import barnJson from '../../../scenarios/barn.json';
import guestJson from '../../../scenarios/guest.json';
import howlJson from '../../../scenarios/howl.json';
import lastJson from '../../../scenarios/last.json';
import rainJson from '../../../scenarios/rain.json';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import type { Keepsake } from '../src/card/types.ts';
import { logOf } from '../src/game/footprint/log.ts';
import { currentBeat, type Play } from '../src/game/play.ts';
import { havingOf, isOpen } from '../src/game/progress/answer.ts';
import { playCard } from '../src/game/progress/card.ts';
import { beginParty } from '../src/game/progress/start.ts';
import { checkScenario, checkStories } from '../src/scenario/check.ts';
import { keepsakesIn, outcomesOf } from '../src/scenario/dealt.ts';
import { epithetOf, keepsakesOf, NATURE_AXES } from '../src/scenario/natures.ts';
import type { Nature } from '../src/scenario/types.ts';
import { book, put } from './cave.ts';

const last = parseScenario(lastJson);
const stories = [barnJson, rainJson, howlJson, guestJson].map((j) => parseScenario(j));
const all = [...stories, last];
const begin = (keepsakes: Keepsake[] = [], features: string[] = []) =>
  beginParty(
    last,
    book,
    [{ name: 'リオ', keepsakes, features: features.flatMap((f) => book.features?.[f] ?? []) }],
    all,
  );
const spoken = (text: string) =>
  text.replaceAll('ネル', 'わたし').replaceAll('「', '『').replaceAll('」', '』');
const walk = (play: Play, ...ids: string[]) => ids.reduce((p, id) => put(p, id, [6, 6]), play);
function useFeature(id: string): Play {
  const card = book.features?.[id];
  if (!card) throw new Error(`特徴 "${id}" がありません`);
  return playCard(walk(begin([], [id]), 'sit-nel'), card);
}
const kept = (id: string) => stories.flatMap(keepsakesIn).filter((k) => k.id === id);
/** 前の話で、その性格の行動を、出てくるだけ選んできた人 */
const lived = (...natures: Nature[]) =>
  stories.flatMap((s) =>
    Object.values(s.beats).flatMap((b) =>
      b.sceneCards.flatMap((c) =>
        c.nature && natures.includes(c.nature) ? (c.outcome.keepsake ?? []) : [],
      ),
    ),
  );
const shown = (play: Play) =>
  currentBeat(play)
    .sceneCards.filter((c) => isOpen(c, play.tried, havingOf(play)))
    .map((c) => c.card.id);
const endOf = (play: Play) =>
  logOf(play)
    .at(-1)
    ?.lines.map((l) => l.text) ?? [];
const ROUTE = ['sit-nel', 'call-together', 'write-again'];

describe('5話目「納屋裏ギルド、最後の依頼」（#378）', () => {
  it('検査に通り、4話目の続きになっている', () => {
    expect(checkScenario(last, book)).toEqual([]);
    expect(checkStories(all)).toEqual([]);
    expect(last.follows).toBe('guest');
  });
  it('だれも傷つかず、戦闘も、結末で選ぶ特徴も無い', () => {
    expect(outcomesOf(last).filter((o) => o.outcome.hurt ?? o.outcome.feature)).toEqual([]);
    expect(Object.values(last.beats).filter((b) => b.battle)).toEqual([]);
  });
  it('4話目でもらえる特徴は、どれも荷車の場面で使える', () => {
    const given = outcomesOf(stories[3] ?? last).flatMap((o) => o.outcome.grant ?? []);
    expect(given).toHaveLength(6);
    for (const id of given.filter((g) => typeof g === 'string'))
      expect(useFeature(id).beatId).toBe('page');
  });
  it('鍋のふたを貸した人にだけ、返しに来たことが分かる行動が出る', () => {
    expect(shown(begin(kept('guest-lid')))).toContain('see-lid');
    expect(shown(begin())).not.toContain('see-lid');
  });
  it('選んできた行動で、8つの二つ名のどれも付く', () => {
    const [move, touch, sight] = NATURE_AXES;
    const names = move.flatMap((a) =>
      touch.flatMap((b) =>
        sight.map((c) => {
          const play = walk(begin(lived(a, b, c)), ...ROUTE);
          const name = last.beats['done']?.epithets?.[`${a}-${b}-${c}`] ?? '';
          expect(endOf(play)).toContain(
            `ネル（笑顔）：「納屋裏ギルドは、{名前}さんに、二つ名をおくります。——『${name}』」`,
          );
          return name;
        }),
      ),
    );
    expect(new Set(names).size).toBe(8);
  });
  it('理由になった思い出を、組ごとに1つずつ、行を分けて、見つけた順に読みあげる', () => {
    const play = walk(begin(lived('bold', 'head', 'dreamer')), ...ROUTE);
    const read = endOf(play).find((t) => t.startsWith('ネル：「——'));
    const said = keepsakesOf(play).map((k) => `——${spoken(k.text)}`);
    const lines = said.filter((t) => read?.includes(t));
    expect(lines).toHaveLength(3);
    expect(read).toBe(`ネル：「${lines.join('\n')}」`);
  });
  it('読みあげるネルは、自分のことを「わたし」と言う', () => {
    const read = endOf(walk(begin(), ...ROUTE)).find((t) => t.startsWith('ネル：「——'));
    expect(read).toContain('——書けないわたしのとなりに、');
    expect(read?.slice(3)).not.toMatch(/ネル|「.*「/);
  });
  it('読みあげる思い出の無いシーンの reader は、検査に掛かる', () => {
    const page = { ...last.beats['page'], reader: { name: 'ネル', self: 'わたし' } };
    const bad = parseScenario({ ...lastJson, beats: { ...lastJson.beats, page } });
    expect(checkScenario(bad, book).map((p) => p.rule)).toContain('epithet-word-pairs');
  });
  it('手札だけで進み、付いたタグが少なくても、二つ名が付く', () => {
    const play = walk(begin(), 'wood-license', 'run', 'write-forever');
    expect(endOf(play).join('')).toContain('『やさしい語り部』');
    expect(endOf(play).join('')).not.toMatch(/\{二つ名\}|\{思い出\}/);
  });
  it('二つ名は、5話目を終えるまでは冒険者証に出ない', () => {
    expect(epithetOf(all, lived('bold', 'heart', 'dreamer'))).toBeUndefined();
    const play = walk(begin(lived('bold', 'heart', 'dreamer')), ...ROUTE);
    expect(epithetOf(all, keepsakesOf(play))).toBe('物語の勇者');
  });
  it('前の話に無い思い出のカードと、片方だけの二つ名は、検査に掛かる', () => {
    const alone = { ...last, follows: undefined };
    expect(checkStories([...stories, alone]).map((p) => p.rule)).toContain('when-kept-exists');
    const { epithets: _, ...done } = last.beats['done'] ?? {
      title: '',
      text: [],
      sceneCards: [],
      byCard: {},
      byKind: {},
    };
    const bare = { ...last, beats: { ...last.beats, done } };
    expect(checkScenario(bare, book).map((p) => p.rule)).toContain('epithet-word-pairs');
  });
});
