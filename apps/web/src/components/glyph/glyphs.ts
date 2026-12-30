import type { Kind } from '@cartagraph/core/card/types.ts';
import { type Art, own } from '../credit/credit.ts';
import agility from './icons/agility.svg';
import charm from './icons/charm.svg';
import feature from './icons/feature.svg';
import power from './icons/power.svg';
import sight from './icons/sight.svg';
import speech from './icons/speech.svg';
import wisdom from './icons/wisdom.svg';

export type GlyphName = Kind | '魅力' | '特徴';

/**
 * 種類のアイコンは、対応する能力値にも使う（#376）。形だけを使い、色は種類の色で塗る（glyph.css）。
 * 魅力だけは、話術のふきだしでは伝わらないので、同じ色の別の絵にする（人間の指摘）
 * 好みの絵に差し替えるときは、icons/ のファイルを入れ替え、credit を書き直す
 */
export const GLYPHS: Record<GlyphName, Art> = {
  力わざ: { label: '力わざ', icon: power, credit: own('にぎりこぶし') },
  身のこなし: { label: '身のこなし', icon: agility, credit: own('走る人') },
  知恵: { label: '知恵', icon: wisdom, credit: own('開いた本') },
  話術: { label: '話術', icon: speech, credit: own('ふきだし') },
  観察: { label: '観察', icon: sight, credit: own('目') },
  魅力: { label: '魅力', icon: charm, credit: own('笑顔') },
  特徴: { label: '特徴', icon: feature, credit: own('人と星') },
};

export const abilityGlyph = (kind: Kind): GlyphName => (kind === '話術' ? '魅力' : kind);

const isGlyph = (g: string): g is GlyphName => g in GLYPHS;
export const GLYPH_NAMES = Object.keys(GLYPHS).filter(isGlyph);
