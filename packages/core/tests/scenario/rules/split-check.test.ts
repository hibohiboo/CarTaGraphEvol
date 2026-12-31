import { describe, expect, it } from 'vitest';
import { checkScenario } from '../../../src/scenario/check.ts';
import type { Beat, Scenario, SplitSpec } from '../../../src/scenario/types.ts';
import { beat, book, ending } from '@cartagraph/schema/tests/fixtures.ts';

const next = (to: string): Partial<Beat> => ({
  situation: ['静かだ'],
  sceneCards: [{ card: { id: to, name: to, text: '' }, outcome: { text: [], to, from: 'seed' } }],
});
const spec: SplitSpec = {
  ask: '',
  pick: 1,
  groups: [
    { id: 'x', label: '', place: '右' },
    { id: 'y', label: '', place: '左' },
  ],
  to: 'right',
};

function story(beats: Record<string, Beat> = {}, split: Partial<SplitSpec> = {}): Scenario {
  return {
    id: 't',
    title: 'て',
    summary: 'て',
    kind: 'exam',
    start: 'part',
    party: { min: 2, max: 2 },
    beats: {
      part: beat({ title: 'part', situation: ['静かだ'], split: { ...spec, ...split } }),
      right: beat({ title: 'right', group: 'x', ...next('left') }),
      left: beat({ title: 'left', group: 'y', ...next('meet') }),
      meet: beat({ title: 'meet', ...next('end') }),
      end: ending(),
      ...beats,
    },
  };
}
const rules = (s: Scenario) => checkScenario(s, book).map((p) => p.rule);

describe('二手に分かれるシーンの検査（#419）', () => {
  it('分かれて、組のシーンを通り、合流する話は、問題なし', () => {
    expect(checkScenario(story(), book)).toEqual([]);
  });
  it('どちらかの組に人が残らない・組の id が同じ・持てないカードを持つのは、見つける', () => {
    expect(rules(story({}, { pick: 2 }))).toEqual(['split-fits']);
    expect(rules({ ...story(), party: { min: 1, max: 2 } })).toEqual(['split-fits']);
    const [x, y] = spec.groups;
    expect(rules(story({}, { groups: [x, { ...y, holds: ['nope'] }] }))).toEqual(['split-fits']);
    expect(rules(story({}, { groups: [x, { ...y, id: 'x' }] }))).toContain('split-fits');
  });
  it('命の危険がある話では、分かれられない', () => {
    expect(rules({ ...story(), deadly: true })).toEqual(['split-fits']);
  });
  it('分かれるシーンに、カードや戦闘は置けない', () => {
    const part = beat({ title: 'part', ...next('right'), split: spec });
    expect(rules(story({ part }))).toEqual(['split-fits']);
  });
  it('合流したあとに、分かれないまま組のシーンへ着く話は、見つける', () => {
    const meet = beat({ title: 'meet', ...next('again') });
    const again = beat({ title: 'again', group: 'x', ...next('end') });
    expect(rules(story({ meet, again }))).toEqual(['group-after-split']);
  });
  it('行き先が無ければ、見つける', () => {
    expect(rules(story({}, { to: 'nope' }))).toContain('target-exists');
  });
  it('組のシーンでない所に場所を書く・組のシーンで結末にするのは、見つける', () => {
    expect(rules(story({ meet: beat({ title: 'meet', place: '右', ...next('end') }) }))).toEqual([
      'group-scene',
    ]);
    expect(
      rules(
        story({
          left: beat({ title: 'left', group: 'y', ...next('end') }),
          end: { ...ending(), group: 'y' },
        }),
      ),
    ).toContain('group-scene');
  });
  it('その人がいるときだけ出るカードは、先へ進めるカードに数えない', () => {
    const [only] = next('left').sceneCards ?? [];
    const right = beat({
      title: 'right',
      group: 'x',
      situation: ['静かだ'],
      sceneCards: only ? [{ ...only, when: { here: ['リオ'] } }] : [],
    });
    expect(rules(story({ right }))).toEqual(['can-advance']);
  });
});
