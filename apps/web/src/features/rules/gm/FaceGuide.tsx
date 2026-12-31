import { FACE_LOOKS } from '../../../components/face/looks.ts';
import { MarkList } from '../../../components/mark/MarkList.tsx';
import { sourceUrl } from '../../../lib/github.ts';
import { Heading } from '../Heading.tsx';

const MARK = 'apps/web/src/components/mark';
const WORLD = 'apps/web/src/components/world';

const EXAMPLE = `import nelProud from './icons/nel/proud.webp';

export const NEL_LOOKS = looks('ネル', {
  笑顔: nelSmile,
  得意げ: nelProud,
  …
});`;

const BORROWED = `export const NEL_LOOKS = {
  ...looks('ネル', { 笑顔: nelSmile }),
  得意げ: { label: '得意げ', icon: nelProud, credit: { name, author, license, source } },
};`;

export function FaceGuide() {
  return (
    <>
      <Heading id="g-face" level={3} />
      <ul className="list">
        <li>
          <b>どの NPC に、どの表情があるかを見たい</b>
          ：「世界観」の「カード」で、その人のカードを押す。世界観カードの無い仲間は、ここでは見られないが、仮の表情（
          {Object.keys(FACE_LOOKS.woman).join('・')}）を使える。
        </li>
        <li>
          <b>台詞に表情を付けたい</b>
          ：遊んでいる画面で、メニューの「文を直す」。「ネル：「…」」を「ネル（笑顔）：「…」」に書き換える。（）は全角。その台詞だけ絵が変わり、書かなければ、いつもの絵になる。ネルとトトと、その親たち、ベルハイムの四人の絵には顔が無いので、感情マークといっしょに使うと伝わりやすい。書き方の決まりは、このページの「シナリオのつくり」。
        </li>
        <li>
          <b>台詞に、汗や「！」のような感情マークを付けたい</b>
          ：表情と同じように、名前の後ろに［］で書く。「ネル［びっくり］：「…」」とすると、アイコンの右上に出る。［］は全角。表情の絵とは別なので、マークだけでも、「ネル（驚き）［びっくり］：「…」」のように両方でもよい。絵の無い人にも付けられる。使えるマーク：
          <MarkList />
        </li>
        <li>
          <b>ここに無いマークを付けたい</b>
          ：「♪」や「💢」のような記号と絵文字は、「ネル［♪］：「…」」のように、2文字まで、そのまま書けば出る。絵文字の形は、端末によって少し違う。自分で描いたマークは、リポジトリの{' '}
          <code>{MARK}/icons/</code> に絵を置き、
          <a href={sourceUrl(`${MARK}/marks.ts`)} target="_blank" rel="noreferrer">
            marks.ts
          </a>
          に1行足して、PR にする。
        </li>
        <li>
          <b>書いた表情やマークが合っているかを確かめたい</b>
          ：「シナリオ編集」か、メニューの「シーンを直す」で書くと、「検査」に、その人に無い表情や、無いマークが、使えるものといっしょに出る。「文を直す」で書いた分は、そこの検査には出ない。無い表情ならいつもの絵が出て、無いマークなら何も出ず、PR
          の検査で止まる。
        </li>
        <li>
          <b>絵を差し替えたい・表情を増やしたい</b>
          ：アプリの画面からはできない。リポジトリのファイルを直して、PR にする。
          <ol>
            <li>
              絵のファイル（PNG か WebP）を、<code>{WORLD}/icons/</code>
              の中の、人ごとのフォルダに置く。正方形で、頭から胸までが入るように切り取る。漫画の記号は絵に描かず、感情マークで付ける。
            </li>
            <li>
              ネルとトトと、その親たちの絵は、
              <a href={sourceUrl(`${WORLD}/cast.ts`)} target="_blank" rel="noreferrer">
                cast.ts
              </a>
              に、ベルハイムの人とモンスターの絵は、
              <a href={sourceUrl(`${WORLD}/bell-cast.ts`)} target="_blank" rel="noreferrer">
                bell-cast.ts
              </a>
              に、1行ずつ書いてある。行の名前が、台詞の（）に書く名前になる。同じ名前の行を書き換えれば差し替わり、新しい名前の行を足せば増える。import
              は、ファイルの上のほうに書く。
              <pre className="rules-code">{EXAMPLE}</pre>
            </li>
            <li>
              ほかの人に絵を足すとき、村の人なら、cast.ts に、ネルと同じ形でその人の分を書き、
              <a href={sourceUrl(`${WORLD}/arts.ts`)} target="_blank" rel="noreferrer">
                arts.ts
              </a>
              の <code>CARD_ARTS</code>（いつもの絵）と <code>CARD_LOOKS</code>
              （表情）につなぐ。ベルハイムの人なら、bell-cast.ts の <code>BELL_ARTS</code>
              （いつもの絵）と <code>BELL_LOOKS</code>
              （表情）に1行ずつ足すだけでよい。表情の絵がまだ無い人は、表情を <code>
                {'{}'}
              </code>{' '}
              と書く。鍵は、
              <a href={sourceUrl('data/world.json')} target="_blank" rel="noreferrer">
                world.json
              </a>
              にある世界観カードの id（ネルは <code>nel</code>
              ）。世界観カードの無い人は、先に「世界観」でカードを足す。カードの名前は、台詞に書く名前と同じにする。
            </li>
            <li>
              借りた絵なら、<code>credit</code> に、作者・利用規約・配布ページを書く。
              <pre className="rules-code">{BORROWED}</pre>
            </li>
          </ol>
        </li>
      </ul>
    </>
  );
}
