import { expect, test } from 'vitest';
import { SPEECH } from '@cartagraph/core/scenario/rules/talk-check.ts';
import { scenarios } from '../../src/app/data.ts';
import { talkFaces } from '../../src/app/talk-faces.ts';
import type { TalkFace } from '../../src/components/talk/faces.ts';

const textsIn = (v: unknown): string[] => {
  if (typeof v === 'string') return [v];
  return v && typeof v === 'object' ? Object.values(v).flatMap(textsIn) : [];
};

/** その人に無い表情を書いた台詞 */
const unknownLooks = (texts: string[], faces: Partial<Record<string, TalkFace>>): string[] =>
  texts.filter((t) => {
    const [, who = '', look] = SPEECH.exec(t) ?? [];
    return look && !faces[who]?.looks?.[look];
  });

test('台詞に書いた表情の絵が、その人にある（#396）', () => {
  expect(unknownLooks(textsIn(scenarios), talkFaces)).toEqual([]);
});

test('その人に無い表情は見つかる（#396）', () => {
  const bad = ['ネル（ねむい）：「…」', 'だれか（笑顔）：「…」'];
  expect(unknownLooks(['ネル（笑顔）：「…」', 'ネル：「…」', ...bad], talkFaces)).toEqual(bad);
});
