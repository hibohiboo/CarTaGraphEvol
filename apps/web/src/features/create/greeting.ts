import type { LogLine, LogScene } from '@cartagraph/core/game/footprint/log.ts';

export const ARRIVE = {
  title: '冒険者ごっこ',
  text: [
    '冒険者にあこがれる子供は、どこの村にもいる。きみも、そのひとりだ。',
    '街の冒険者ギルドには、まだ行ったことがない。だから友だちと、納屋の裏に、自分たちのギルドを作った。ひっくり返した樽が受付で、受付嬢の役はネル。先輩冒険者の役は、トト。',
    'ごっこ遊びの決まりは、ひとつだけ。ネルが「ドラゴン」と言ったら、それはドラゴンだ。',
  ],
  put: '受付へ行く',
};

export const DESK = {
  title: '納屋裏の冒険者ギルド',
  text: [
    '樽の向こうで、ネルがすましている。きょうのネルは、受付嬢だ。',
    'ネル（リボンなし）：「いらっしゃいませ。お名前は？」',
  ],
  put: '名乗る',
};

export const askHome = (name: string): string =>
  `ネル（リボンなし）：「${name}さん、ですね。おうちは、どこですか？」`;

export const FACE = {
  text: 'ネル（リボンなし）：「では、帳面に、似顔絵をかきます」',
  put: 'かいてもらう',
};

const line = (text: string): LogLine => ({ kind: 'line', text });
const put = (text: string): LogLine => ({ kind: 'put', text });

/** 続けて始まる冒険の、過去ログの頭に載せる（#380） */
export const greetingLog = (name: string, born: string): LogScene[] => [
  { title: ARRIVE.title, lines: [...ARRIVE.text.map(line), put(ARRIVE.put)] },
  {
    title: DESK.title,
    lines: [
      ...DESK.text.map(line),
      put(DESK.put),
      line(askHome(name)),
      put(born),
      line(FACE.text),
      put(FACE.put),
    ],
  },
];
