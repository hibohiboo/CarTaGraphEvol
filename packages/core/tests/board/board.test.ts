import barn from '../../../../scenarios/barn.json';
import cave from '../../../../scenarios/cave.json';
import escort from '../../../../scenarios/escort.json';
import exam from '../../../../scenarios/exam.json';
import village from '../../../../scenarios/village.json';
import wolves from '../../../../scenarios/wolves.json';
import { describe, expect, it } from 'vitest';
import { parseScenario } from '@cartagraph/schema/game/scenario.ts';
import {
  autoPhaseOf,
  pathsOf,
  PHASE_IDS,
  PHASES,
  phasesOf,
  sceneTypeOf,
  type Phase,
} from '../../src/board/phase.ts';
import { withNote } from '../../src/scenario/write.ts';
import { BOARD, boardOf, type Board, type Point } from '../../src/board/board.ts';

const scenarios = [barn, cave, escort, exam, village, wolves].map((d) => parseScenario(d));
const find = (id: string) => {
  const s = scenarios.find((x) => x.id === id);
  if (!s) throw new Error(`${id} がありません`);
  return s;
};

/** 線を、まっすぐな区間に分ける */
const partsOf = (line: Board['lines'][number]) =>
  line.points.flatMap((p, i): { a: Point; b: Point }[] => {
    const a = line.points[i - 1];
    return a ? [{ a, b: p }] : [];
  });
/** 区間が、カードの中を通るか。カードの上下の端に付くのはよい */
const crosses = ({ a, b }: { a: Point; b: Point }, c: Point) =>
  Math.max(a.x, b.x) > c.x &&
  Math.min(a.x, b.x) < c.x + BOARD.card.w &&
  Math.max(a.y, b.y) > c.y + 0.001 &&
  Math.min(a.y, b.y) < c.y + BOARD.card.h - 0.001;

describe.each(scenarios.map((s) => [s.title, s] as const))('ボード（#237）：%s', (_, s) => {
  const board = boardOf(s);

  it('すべてのシーンが1枚ずつ並び、幅に収まる', () => {
    expect(board.cards).toHaveLength(Object.keys(s.beats).length);
    expect(new Set(board.cards.map((c) => c.id))).toEqual(new Set(Object.keys(s.beats)));
    for (const c of board.cards) {
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.x + BOARD.card.w).toBeLessThanOrEqual(BOARD.width);
    }
  });
  it('行き先はすべて線で結ばれる', () => {
    const drawn = board.lines.flatMap((l) => [
      `${l.from}>${l.to}`,
      ...(l.both ? [`${l.to}>${l.from}`] : []),
    ]);
    const paths = [...pathsOf(s)].flatMap(([from, list]) => list.map((to) => `${from}>${to}`));
    expect(drawn).toHaveLength(paths.length);
    expect(new Set(drawn)).toEqual(new Set(paths));
  });
  it('線はカードの下を通らず、ボードからはみ出さない', () => {
    const under = board.lines.flatMap((l) =>
      partsOf(l).flatMap((p) =>
        board.cards.filter((c) => crosses(p, c)).map((c) => `${l.from}>${l.to} が ${c.id} の下`),
      ),
    );
    expect(under).toEqual([]);
    for (const { x, y } of board.lines.flatMap((l) => l.points)) {
      expect(x > 0 && x < BOARD.width && y > 0 && y < board.height).toBe(true);
    }
  });
});

/** まっすぐな区間が乗っている線。その向きでなければ undefined */
const lineOf = (p: { a: Point; b: Point }, axis: 'x' | 'y') =>
  p.a[axis] === p.b[axis] ? p.a[axis] : undefined;
/** 2つの区間が、同じ直線の上で重なる長さ */
const shared = (p: { a: Point; b: Point }, q: { a: Point; b: Point }): number => {
  const along = (axis: 'x' | 'y', other: 'x' | 'y') => {
    const at = lineOf(p, axis);
    if (at === undefined || at !== lineOf(q, axis)) return 0;
    const [a, b] = [p.a[other], p.b[other]];
    const [c, d] = [q.a[other], q.b[other]];
    return Math.min(Math.max(a, b), Math.max(c, d)) - Math.max(Math.min(a, b), Math.min(c, d));
  };
  return Math.max(along('x', 'y'), along('y', 'x'));
};

describe('ボードの線（#237）', () => {
  const cases = scenarios.flatMap((s) => [
    { name: `${s.title}（選ばない）`, s },
    ...Object.entries(s.beats).flatMap(([id, b]) =>
      PHASE_IDS.map((phase) => ({
        name: `${s.title}（${b.title}：${PHASES[phase]}）`,
        s: { ...s, beats: { ...s.beats, [id]: { ...b, phase } } },
      })),
    ),
  ]);

  it.each(cases.map((c) => [c.name, c.s] as const))(
    '出るカードも行き先も違う線は、重ならない：%s',
    (_name, s) => {
      const { lines } = boardOf(s);
      const clash = lines.flatMap((l, i) =>
        lines.slice(i + 1).flatMap((m) => {
          if (l.from === m.from || l.to === m.to) return [];
          const over = partsOf(l).some((p) => partsOf(m).some((q) => shared(p, q) > 0.01));
          return over ? [`${l.from}>${l.to} と ${m.from}>${m.to}`] : [];
        }),
      );
      expect(clash).toEqual([]);
    },
  );
  it('行って戻れる線と、行くだけの線は、根元が分かれる', () => {
    const roots = boardOf(find('village'))
      .lines.filter((l) => l.from === 'square')
      .map((l) => `${String(l.both)} ${String(l.points[0]?.x)}`);
    expect(new Set(roots).size).toBe(2);
  });
});

describe('フェイズ（#243）', () => {
  const first = find('barn');
  const choose = (id: string, phase?: Phase) => {
    const beat = first.beats[id];
    if (!beat) throw new Error(`${id} がありません`);
    return { ...first, beats: { ...first.beats, [id]: withNote(beat, { phase }) } };
  };

  it('クライマックスを選ぶと、その前がミドル、後がエンディングになる', () => {
    expect(phasesOf(first)).toEqual([
      { phase: 'opening', steps: [['desk']] },
      { phase: 'middle', steps: [['yard']] },
      { phase: 'climax', steps: [['yard-hay']] },
      { phase: 'ending', steps: [['desk-again'], ['done']] },
    ]);
  });
  it('選ばなければ、クライマックスは無い', () => {
    expect(phasesOf(choose('yard-hay')).map((p) => p.phase)).toEqual([
      'opening',
      'middle',
      'ending',
    ]);
  });
  it('選んだフェイズを、自動より優先する。自動ならどうなるかも分かる', () => {
    const s = choose('yard', 'opening');
    expect(phasesOf(s)[0]).toEqual({ phase: 'opening', steps: [['desk'], ['yard']] });
    expect(autoPhaseOf(s, 'yard')).toBe('middle');
    expect(autoPhaseOf(s, 'yard-hay')).toBe('middle');
    expect(autoPhaseOf(s, 'desk-again')).toBe('ending');
  });
  it('どこからも行けないシーンも、ミドルの後ろに並ぶ', () => {
    const extra = { title: '足したシーン', text: [], sceneCards: [], byCard: {}, byKind: {} };
    const s = { ...first, beats: { extra, ...first.beats } };
    expect(phasesOf(s)[1]).toEqual({ phase: 'middle', steps: [['yard'], ['extra']] });
  });
  it('種別は、選んだものを優先し、選んでいなければ戦闘と結末が自動で付く', () => {
    const beat = { title: '', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true };
    expect(sceneTypeOf(beat)).toBe('end');
    expect(sceneTypeOf({ ...beat, type: 'talk' })).toBe('talk');
  });
  it('行って戻れるシーンは、1本の線にまとまる', () => {
    const lines = boardOf(find('village')).lines.filter((l) => l.both);
    expect(lines.map((l) => `${l.from}>${l.to}`)).toEqual([
      'square>mill',
      'square>hill',
      'square>shop',
    ]);
  });
});
