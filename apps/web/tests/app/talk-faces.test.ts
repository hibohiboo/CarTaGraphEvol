import { expect, test } from 'vitest';
import { scenarios } from '../../src/app/data.ts';
import { talkFaces } from '../../src/app/talk-faces.ts';
import { FACE_LOOKS } from '../../src/components/face/looks.ts';
import { lookProblems } from '../../src/components/talk/look-check.ts';

test('台詞に書いた表情の絵が、その人にある（#396）', () => {
  expect(scenarios.flatMap((s) => lookProblems(s, talkFaces))).toEqual([]);
});

test('その人に無い表情は見つかる（#396）', () => {
  const text = [
    'ネル（笑顔）：「…」',
    'ネル：「…」',
    'ネル（ねむい）：「…」',
    'だれか（笑顔）：「…」',
  ];
  const a = { title: '', text, sceneCards: [], byCard: {}, byKind: {} };
  expect(lookProblems({ beats: { a } }, { ネル: { looks: FACE_LOOKS.woman } })).toEqual([
    'ネルに、表情「ねむい」の絵がありません（使える表情：笑顔・驚き・しょんぼり・照れ）：ネル（ねむい）：「…」',
    'だれかに、表情「笑顔」の絵がありません（使える表情：なし）：だれか（笑顔）：「…」',
  ]);
});
