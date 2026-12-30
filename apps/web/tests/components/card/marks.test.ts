import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type FeatureFace, Marks } from '../../../src/components/card/Marks.tsx';

const iconsOf = (feature: FeatureFace | undefined, mark?: string) =>
  [
    ...renderToStaticMarkup(createElement(Marks, { kind: '観察', mark, feature })).matchAll(
      /title="(.+?)"/g,
    ),
  ].map((m) => m[1]);

describe('カードの左上のアイコン（#376）', () => {
  it('行動カードは種類だけ、特徴は特徴と種類の2つ、はじめに選ぶ特徴は特徴だけ', () => {
    expect(iconsOf(undefined)).toEqual(['観察']);
    expect(iconsOf('found')).toEqual(['特徴', '観察']);
    expect(iconsOf('born')).toEqual(['特徴']);
  });
  it('印の字を渡したときは、アイコンを出さない', () => {
    expect(iconsOf(undefined, '命')).toEqual([]);
  });
});
