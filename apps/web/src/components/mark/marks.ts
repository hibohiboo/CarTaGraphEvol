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

/** ♪ や絵文字のような記号は、登録しなくても、そのまま出す。ことばは、名前の書き間違いを見つけるために出さない */
export const isSymbol = (name: string): boolean => /^[^\p{L}\p{N}]{1,4}$/u.test(name);
