import { type Art, own } from '../credit/credit.ts';
import anger from './icons/anger.svg';
import blush from './icons/blush.svg';
import question from './icons/question.svg';
import sleepy from './icons/sleepy.svg';
import sparkle from './icons/sparkle.svg';
import surprise from './icons/surprise.svg';
import sweat from './icons/sweat.svg';
import tear from './icons/tear.svg';

const mark = (label: string, icon: string): Art => ({
  label,
  icon,
  credit: own(`感情マーク（${label}）`),
});

/**
 * 台詞の「ネル［びっくり］：「…」」で選ぶ、感情マーク（#401）。鍵は、［］に書く名前。
 * 足すときは、icons/ に絵を置いて import し、ここに1行書く
 */
export const MARKS: Partial<Record<string, Art>> = {
  びっくり: mark('びっくり', surprise),
  はてな: mark('はてな', question),
  きらきら: mark('きらきら', sparkle),
  怒り: mark('怒り', anger),
  なみだ: mark('なみだ', tear),
  汗: mark('汗', sweat),
  照れ: mark('照れ', blush),
  ねむい: mark('ねむい', sleepy),
};

export const MARK_NAMES = Object.keys(MARKS);

/** 見た目の1文字ずつに分ける。「❤️」や「🙇🏻‍♀️」は、いくつもの符号でできている */
const lettersOf = (text: string): string[] =>
  Array.from(new Intl.Segmenter('ja').segment(text), (s) => s.segment);

/** 絵文字か、目に見える記号。数字の絵文字（1️⃣）は、囲みの符号で見分ける */
const SYMBOL = /^(?:[\p{P}\p{S}]|\p{Extended_Pictographic}|.*\u{20E3})/u;

/** ♪ や絵文字のような記号は、2文字まで、登録しなくてもそのまま出す。ことばは、名前の書き間違いを見つけるために出さない */
export const isSymbol = (name: string): boolean => {
  const letters = lettersOf(name);
  return letters.length <= 2 && letters.every((c) => SYMBOL.test(c));
};

export const isPair = (name: string): boolean => lettersOf(name).length > 1;
