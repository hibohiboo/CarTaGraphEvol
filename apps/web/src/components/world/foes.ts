import { type Art, own } from '../credit/credit.ts';
import { BELL_ARTS } from './bell-cast.ts';
import boxMan from './icons/foes/box-man.webp';
import brute from './icons/foes/brute.webp';
import clubMan from './icons/foes/club-man.webp';
import ratEar from './icons/foes/rat-ear.webp';
import ratLord from './icons/foes/rat-lord.webp';
import ratPot from './icons/foes/rat-pot.webp';

const drawn = (label: string, icon: string): Art => ({ label, icon, credit: own(label) });

/** 戦闘で出す敵の絵。鍵は、シナリオの敵に書く art */
export const FOE_ARTS: Partial<Record<string, Art>> = {
  'giant-rat': BELL_ARTS['giant-rat'],
  'rat-pot': drawn('鍋かぶり', ratPot),
  'rat-ear': drawn('片耳の大ねずみ', ratEar),
  'rat-lord': drawn('白い背のぬし', ratLord),
  'box-man': drawn('箱の男', boxMan),
  brute: drawn('大男', brute),
  'club-man': drawn('棒の男', clubMan),
};
