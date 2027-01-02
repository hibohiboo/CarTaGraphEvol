import { type Art, own } from '../../../components/credit/credit.ts';
import { PARTY } from '../../../components/party/places.ts';
import rise from '../../../components/skill/rise.svg';
import barrel from './icons/barrel.svg';
import bell from './icons/bell.svg';
import board from './icons/board.svg';
import candle from './icons/candle.svg';
import door from './icons/door.svg';
import inn from './icons/inn.svg';
import join from './icons/join.svg';
import ledger from './icons/ledger.svg';
import license from './icons/license.svg';

const jokki = own('ジョッキ');
const taru = own('樽');

/** 好みの絵に差し替えるときは、icons/ のファイルを入れ替え（形式を変えるなら import も）、credit を書き直す */
export const INN = {
  inn: { label: '冒険者の酒場', icon: inn, credit: jokki },
  party: PARTY,
  ledger: { label: '宿帳', icon: ledger, credit: own('帳面') },
  board: { label: '掲示板', icon: board, credit: own('掲示板') },
  license: { label: '冒険者証', icon: license, credit: own('冒険者証') },
  join: { label: '新しく登録', icon: join, credit: own('登録用紙') },
  gone: { label: '旅の終わり', icon: candle, credit: own('ろうそく') },
  back: { label: '酒場に戻る', icon: inn, credit: jokki },
  door: { label: '酒場を出る', icon: door, credit: own('扉') },
} satisfies Record<string, Art>;

export const GUILD = {
  guild: { label: '納屋裏', icon: barrel, credit: taru },
  license: INN.license,
  join: { ...INN.join, label: '新しく始める' },
  back: { label: '納屋裏に戻る', icon: barrel, credit: taru },
  door: { ...INN.door, label: '納屋裏を出る' },
} satisfies Record<string, Art>;

const gate = own('鐘のある門');

export const CITY = {
  city: { label: '街', icon: bell, credit: gate },
  license: INN.license,
  level: { label: 'レベルアップ', icon: rise, credit: own('上向きの山形') },
  /** 名前は「次は、だれ」に替えて出す */
  next: { label: '次の人', icon: rise, credit: own('上向きの山形') },
  back: { label: '街に戻る', icon: bell, credit: gate },
  reset: { ...INN.join, label: 'はじめから' },
  door: { ...INN.door, label: '街を出る' },
} satisfies Record<string, Art>;

export type Place = keyof typeof INN;
export type GuildPlace = keyof typeof GUILD;
export type CityPlace = keyof typeof CITY;
