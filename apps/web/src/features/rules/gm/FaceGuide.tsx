import { FACE_LOOKS } from '../../../components/face/looks.ts';
import { sourceUrl } from '../../../lib/github.ts';
import { Heading } from '../Heading.tsx';

const WORLD = 'apps/web/src/components/world';

const EXAMPLE = `import nelSmile from './icons/nel/smile.png';

nel: {
  ...FACE_LOOKS.woman,
  笑顔: {
    label: '笑顔',
    icon: nelSmile,
    credit: own('ネルの笑顔'),
  },
},`;

export function FaceGuide() {
  return (
    <>
      <Heading id="g-face" level={3} />
      <ul className="list">
        <li>
          <b>どの NPC に、どの表情があるかを見たい</b>
          ：「世界観」の「カード」で、その人のカードを押す。世界観カードの無い仲間は、ここでは見られないが、同じ仮の表情（
          {Object.keys(FACE_LOOKS.woman).join('・')}）を使える。
        </li>
        <li>
          <b>台詞に表情を付けたい</b>
          ：遊んでいる画面で、メニューの「文を直す」。「ネル：「…」」を「ネル（笑顔）：「…」」に書き換える。（）は全角。その台詞だけ絵が変わり、書かなければ、いつもの絵になる。書き方の決まりは、このページの「シナリオのつくり」。
        </li>
        <li>
          <b>書いた表情が合っているかを確かめたい</b>
          ：「シナリオ編集」か、メニューの「シーンを直す」で、「検査」を見る。その人に無い表情だと、使える表情といっしょに知らせる。「文を直す」では知らせず、いつもの絵が出る。
        </li>
        <li>
          <b>絵を差し替えたい・表情を増やしたい</b>
          ：アプリの画面からはできない。リポジトリのファイルを直して、PR にする。
          <ol>
            <li>
              絵のファイル（SVG か PNG。正方形で、顔を上のほうに）を、<code>{WORLD}/icons/</code>
              の中に、人ごとのフォルダを作って置く。
            </li>
            <li>
              <a href={sourceUrl(`${WORLD}/arts.ts`)} target="_blank" rel="noreferrer">
                arts.ts
              </a>
              の <code>CARD_LOOKS</code>
              に、世界観カードの id
              ごとに書く。「笑顔」の所が、台詞の（）に書く名前になる。同じ名前なら差し替わり、新しい名前なら増える。
              <pre className="rules-code">{EXAMPLE}</pre>
            </li>
            <li>
              いつもの絵を変えるときや、絵の無い人に足すときは、同じファイルの{' '}
              <code>CARD_ARTS</code> にも書く。
            </li>
            <li>
              借りた絵なら、<code>credit</code> に、作者・利用規約・配布ページを書く。
            </li>
          </ol>
        </li>
      </ul>
    </>
  );
}
