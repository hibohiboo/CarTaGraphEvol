import { cardOf, NAME_MAX } from '../../domain/card/character.ts';
import { KINDS, type CharacterBook, type Trait } from '../../domain/card/types.ts';
import './rules.css';

/**
 * ルールブック：いまのゲームの遊び方（#23）。遊び方の文はここが正。
 * 生まれ・得意・札の中身は data/character.json が正なので、写さずに読んで並べる。
 */
export function Rulebook({ book }: { book: CharacterBook }) {
  const names = (ids: string[]) =>
    ids.map((id) => `${cardOf(book, id).name}（${cardOf(book, id).kind}）`).join('・');
  const traits = (list: Trait[]) => (
    <ul className="list">
      {list.map((t) => (
        <li key={t.id}>
          <b>{t.name}</b>：{t.text}
          <br />
          <small>札：{names(t.cards)}</small>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="rulebook">
      <h2>あらまし</h2>
      <p>
        冒険者を1人作り、シナリオを遊ぶ。シナリオは場面の連なりで、場面ごとに手札から札を1枚出して進む。手札に無いことをしたいときは、白紙の札に書いて出す。それが作者への提案になり、取り込まれるとシナリオが育つ。
      </p>

      <h2>冒険者を作る</h2>
      <ol>
        <li>
          <b>生まれ</b>を1つ選ぶ。その生まれの札が、手札に入る。
        </li>
        <li>
          <b>得意</b>を1つ選ぶ。その得意の札が、手札に入る。
        </li>
        <li>
          <b>名前</b>をつける（1〜{NAME_MAX}文字）。
        </li>
      </ol>
      <p>
        手札は、生まれの札・得意の札と、だれでも持つ札（{names(book.common)}
        ）。名前と手札は冒険者証に書かれ、このブラウザに残る。作り直すと、冒険者証は破いて最初からになる。
      </p>
      <h3>生まれ</h3>
      {traits(book.origins)}
      <h3>得意</h3>
      {traits(book.fortes)}

      <h2>札</h2>
      <p>
        札には系統がある：{KINDS.join('・')}。場面は、出された札そのものか、その札の系統に応える。
      </p>

      <h2>シナリオを遊ぶ</h2>
      <ol>
        <li>場面の文を読む。</li>
        <li>
          手札から1枚を出す。札を選んで「出す」を押すか、札を上へはじく。出せる札は次の3つ。
          <ul>
            <li>
              <b>この場面の札</b>：その場面で配られる札。自分の札とは分けて並ぶ。
            </li>
            <li>
              <b>自分の札</b>
              ：冒険者証の手札。場面が応える札だけを出せる。応えない札は灰色になる（場面は、札そのものか、札の系統に応える）。
            </li>
            <li>
              <b>白紙の札</b>：手札に無いことをするとき（下の「白紙の札」）。
            </li>
          </ul>
        </li>
        <li>場面が、出した札に応える。応えの文を読み、次の場面へ進む。</li>
        <li>
          先へ進めなかったときは、同じ場面のまま、別の札を出す。出した札は、その場面ではもう出せない。
        </li>
        <li>結末まで来たら終わり。出した札の並びが、足跡として残る。</li>
      </ol>

      <h2>白紙の札</h2>
      <p>
        手札に無いことをしたいときは、白紙の札に「どうしたいか」を1文で書いて出す。白紙の札は、作者への提案として
        GitHub の Issue になる（「設定」でトークンを入れるとアプリから直に送れる。入れていなければ
        GitHub の画面が開く）。
      </p>
      <p>
        作者が提案を取り込むと、次からその場面で出せる札か、札への応えになる。送った提案がどうなったかは「提案」で見られる。
      </p>
    </div>
  );
}
