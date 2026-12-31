import { expect, test } from 'vitest';
import { campaigns, scenarios } from '../../src/app/data.ts';
import { talkFaces, talkFacesWith } from '../../src/app/talk-faces.ts';
import { FACE_LOOKS } from '../../src/components/face/looks.ts';
import { CAST_FACES } from '../../src/components/world/bell-cast.ts';
import { lookProblems } from '../../src/components/talk/look-check.ts';
import { greetingLog } from '../../src/features/create/greeting.ts';

const iconByName = new Map(Object.values(CAST_FACES).map((a) => [a.label, a.icon]));

test('台詞に書いた表情の絵と、感情マークがある（#396・#401）', () => {
  expect(scenarios.flatMap((s) => lookProblems(s, talkFaces))).toEqual([]);
});

test('冒険者証で変えた顔が、台詞の絵にも出る（#412）', () => {
  const before = talkFaces['ガレス'];
  const after = talkFacesWith([{ name: 'ガレス', face: 'woman' }]);
  expect(before?.icon).toBe(CAST_FACES.gareth.icon);
  expect(after['ガレス']?.looks).toBe(FACE_LOOKS.woman);
  expect(after['セナ']).toEqual(talkFaces['セナ']);
});

test('ベルハイムの四人には、その人の絵が出る（#414）', () => {
  const party = campaigns.flatMap((c) => c.party);
  expect(party.map((p) => talkFaces[p.name]?.icon)).toEqual(
    party.map((p) => iconByName.get(p.name)),
  );
  expect(party.every((p) => iconByName.get(p.name))).toBe(true);
});

test('始まりの画面の台詞にも、その絵がある（#403）', () => {
  const text = greetingLog('リオ', '').flatMap(({ lines }) => lines.map((line) => line.text));
  const a = { title: '', text, sceneCards: [], byCard: {}, byKind: {} };
  expect(text.filter((line) => line.startsWith('ネル（リボンなし）'))).toHaveLength(3);
  expect(lookProblems({ beats: { a } }, talkFaces)).toEqual([]);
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

test('無い感情マークは見つかる。記号と絵文字は、そのまま使える（#401）', () => {
  const text = [
    'ネル［びっくり］：「…」',
    '旅の人［♪］：「…」',
    '旅の人［❤️］：「…」',
    'ネル［びっくし］：「…」',
  ];
  const a = { title: '', text, sceneCards: [], byCard: {}, byKind: {} };
  const found = lookProblems({ beats: { a } }, {});
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('感情マーク「びっくし」はありません');
});
