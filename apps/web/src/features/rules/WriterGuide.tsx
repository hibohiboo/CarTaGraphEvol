import { bookRules, scenarioRules } from '@cartagraph/core/scenario/check.ts';
import { issueUrl } from '../../lib/github.ts';
import { Heading } from './Heading.tsx';

/**
 * シナリオを書く人へ（#62）。シナリオの書き方の文はここが正。
 * 書き方の形は @cartagraph/schema の game/scenario.ts、守る決まりは @cartagraph/core の scenario/check.ts が正で、ここは決まりを写さずに読む
 */
export function WriterGuide() {
  return (
    <div className="rulebook">
      <Heading id="writer" level={2} />
      <p className="lead">遊ぶだけなら読まなくてよい。</p>

      <Heading id="w-outline" level={3} />
      <p>
        シナリオは、リポジトリの <code>scenarios/</code> にある JSON
        の1ファイル。題（title）、ひとこと（summary）、始まりの場面（start）と、場面の一覧（beats）を書く。場面は
        id を付けて並べ、札を出した結果の行き先（to）で、場面と場面をつなぐ。
      </p>
      <p>
        文の中の <code>{'{名前}'}</code>・<code>{'{生まれ}'}</code>・<code>{'{職業}'}</code>
        は、遊んでいる冒険者のものに置き換わる。
      </p>

      <Heading id="w-beat" level={3} />
      <ul className="list">
        <li>
          <b>題（title）</b>：遊ぶ画面の上に出る。
        </li>
        <li>
          <b>説明（text）</b>
          ：場面に入ったときに一度だけ読む文。そこで何が起きたか、だれがいるかを書く。
        </li>
        <li>
          <b>いまの状況（situation）</b>
          ：札を出して同じ場面にとどまったあと、説明の代わりに出す短い文。いま何を前にしているかだけを書く。
        </li>
        <li>
          <b>結末（end）</b>：シナリオの終わりの場面。札も結果も置かない。
        </li>
      </ul>

      <Heading id="w-scene-cards" level={3} />
      <p>
        <b>場面の札（sceneCards）</b>
        は、その場面にだけある札で、だれの手札にも加わる。札（名前・系統・文）と、出したときの結果を書く。どの冒険者でも先へ進めるように、結末でない場面には、出すと先へ進む場面の札を1枚は置く。
      </p>
      <p>
        <b>あとから出てくる札（after）</b>
        ：after に札の id
        を書くと、その札をこの場面で出してとどまったあとにだけ出てくる。仲間と相談すると答え方が増える、などに使う。
      </p>
      <p>
        <b>見る札</b>
        ：場面で見られるものは、系統「観察」の場面の札（例：「入口の様子を見る」）を置き、見るもの（例：「見張りの向きを見る」）を、その札の
        after
        として並べる。見る札を出すと、遊ぶ人の手札は出てきた札と白紙の札にしぼられる。見るものの札の名前は「〜を見る」にする。
      </p>

      <Heading id="w-answers" level={3} />
      <p>場面は、出された札に、次の順で応じる。最初に当たったものだけを使う。</p>
      <ol>
        <li>場面の札（sceneCards）</li>
        <li>
          札そのものに応じた結果（byCard）：生まれ・職業・だれでも持つ札や、配った札の id に応じる。
        </li>
        <li>
          系統に応じた結果（byKind）：系統に応じる。配った札（仲間・持ち物）には、系統では応じない。
        </li>
      </ol>
      <p>
        結果（outcome）には、読む文（text）、行き先（to）、出どころ（from）を書く。to
        を書かなければ、同じ場面にとどまる。出どころは、作者が最初から置いたものなら
        seed、提案から生まれたものならその Issue の番号にする。
      </p>
      <p>
        何人のパーティーで遊ぶシナリオかは、party に min（いちばん少ない人数）と max
        （いちばん多い人数）で書く。人数を決めるなら min と max
        を同じにする。酒場で組めるのは4人までなので、max は4まで。書かなければ1人用になる。
      </p>

      <Heading id="w-dealt" level={3} />
      <p>
        場面の deal
        に書いた札は、その場面に入ったときに配られ、結末まで手札に残る。まとまりは「仲間」（仲間に頼むこと）か「持ち物」（道具を使うこと）。配った札は、場面がその札に
        byCard で応じるときだけ出せる。前の場面で得た札があれば開く道（例：試験官の覚え）も、byCard
        で書く。
      </p>
      <p>
        仲間の札には companion に仲間の id を書き、その仲間をシナリオの companions
        に名前（name）と紹介（text）で書く。遊ぶ人は、冒険者証で仲間ごとの冒険者証（名前・紹介・その仲間の札と、札から数えた能力値）を見られる。持ち物の札には
        companion を書かない。
      </p>

      <Heading id="w-when" level={3} />
      <p>
        <b>手に入れる・手放す（gain・lose）</b>
        ：結果に gain を書くと、その札を仲間・持ち物として手に入れる。lose に札の id
        を書くと、持っているその札を手放す。依頼の礼を受け取る、礼状を品と替える、などに使う。
      </p>
      <p>
        <b>装備を手に入れる（equip）</b>
        ：結果に equip を書くと、その装備の札が袋に入る。札には
        id・名前（name）・文（text）と、部位のタグ（tags
        に「片手」「両手」「頭」「体」のどれか1つ）、変わる値（hp・mp・guard・power・speed）を書く。
      </p>
      <p>
        <b>特徴を見つける（feature）</b>
        ：結果に feature
        を書くと、札を出した人がその特徴を見つける。遊ぶ人には結末まで知らせず、結末で付けるかを選ばせる。character.json
        の features にある特徴なら id
        を、このシナリオだけの特徴なら札（id・name・kind・text）を書く。シナリオだけの特徴の id
        は、ほかの札と重ねない（検査
        features-exist）。特徴は押し付けではなく、遊ぶ人が選ぶものなので、その行動から自然に思いつく性格や体つきにする。場面の
        byCard で、特徴の札そのものに応じてもよい。
      </p>
      <p>
        <b>出てくる条件（when）</b>
        ：場面の札の when に、has（持っているとき）と lacks（持っていないとき）を札の id で書く。has
        の札をすべて持ち、lacks
        の札をどれも持たないときだけ、その札が出てくる。広場と依頼を行き来するシナリオでは、済ませた依頼の礼の札を
        lacks に書いて、済んだ依頼を広場から消す（例：村の頼まれごと）。
      </p>
      <p>
        when の付いた札は出てこないことがあるので、先へ進める札に数えない。when
        のない、先へ進める札を別に置く。
      </p>

      <Heading id="w-roll" level={3} />
      <p>
        <b>判定（roll）</b>
        ：だれでも出せる場面の札の結果に、目標の数（target）と、失敗したときの結果（failure）を書く。2d6
        に、その場面の札の系統の能力値（手札にあるその系統の札の枚数）を足し、目標の数以上なら、もとの結果になる。状況に合う札（byCard・byKind）には判定を置かず、判定なしで成功させる。
      </p>
      <p>
        <b>ダメージ（hurt）</b>
        ：結果に、受けるダメージ（HP を減らす数）を書く。HP は職業で 3〜6 ほどなので、1〜2
        が目安。シナリオに倒れたときの行き先（limit の to）を書くと、HP
        が0になったとき、その場面へ行く。ダメージを受けるシナリオには、倒れたときの行き先を書く。
      </p>
      <p>
        <b>ダメージを受ける人（hurtWho）</b>
        ：パーティーで遊ぶとき、ダメージはふつう札を出した人が受ける。罠などで全員が受けるなら
        all、だれか1人が受けるなら random を書く。倒れたときの行き先へ行くのは、全員の HP
        が0になったとき。
      </p>

      <Heading id="w-battle" level={3} />
      <p>
        場面に battle を書くと、その場面に入ったときに戦闘が始まる。foes
        に敵を並べ、勝ち（win）・負け（lose）・逃げた（flee）の行き先を書く。flee
        を書かなければ逃げられない。戦闘の場面には、場面の札も結果も置かない（勝敗で先へ進む）。
      </p>
      <p>
        敵には
        id・名前（name）・HP（hp）・速さ（speed）・回避（evade）・行動（moves）を書く。行動は名前・カウント（count）・ダメージ（damage）で、上から見て使える最初の1つをする。once
        を付けた行動は1戦闘に1回だけ。仲間を戦わせるときは、companions のその仲間に
        battle（hp・speed・moves）を書く。command: true
        も書くと、遊ぶ人がその仲間の行動と狙いを選ぶ（書かなければ、決まりで自分で動く）。行動に
        guard: true を付けると「かばう」になり、次の自分の手番まで、敵はその仲間を狙う。
      </p>
      <p>
        目安（仮）：速さは、よく使う行動のカウントの1〜2倍（1ラウンドに1〜2回動く）。冒険者の HP は
        3〜6、技のダメージは 1〜5 なので、手下は HP 2〜3、頭目は HP 5 前後、回避は 6〜8。
      </p>

      <Heading id="w-end" level={3} />
      <p>
        end
        を付けた場面に来たら、シナリオは終わる。結末はいくつあってもよい（例：合格・条件付き合格・もう一度）。
      </p>
      <p>
        結末に join（仲間の id
        の並び）を書くと、そこに着いたときいっしょにいる仲間が、冒険者として酒場に登録される。登録できる仲間には、companions
        のその仲間に adventurer（origin・hp・mp・speed・cards・acts、あれば equips）を書く。origin
        は生まれの id で、ふつうの冒険者と同じく、その生まれの札が手札に入る。cards
        は職業の札に当たる手札で、共通の札も足される。生まれ・札・技・装備は character.json
        から選ぶ。HP・MP・速さは職業の幅の中、cards
        は職業の札と同じ枚数にそろえ、名前は1〜10文字にする（検査
        adventurer-like）。シナリオの中では、これまでどおり仲間として動き、登録したあとは、ふつうの冒険者と同じく技を選んで戦う。
      </p>

      <Heading id="w-proposal" level={3} />
      <p>
        遊ぶ人が白紙の札に書いた提案は、Issue として届く。札や結果として足す手順は、リポジトリの{' '}
        <code>docs/process.md</code>「提案を札にする」が正。
      </p>

      <Heading id="w-checks" level={3} />
      <p className="lead">
        シナリオは、次の決まりで検査している（<code>npm run check:scenarios</code>）。
      </p>
      <ul className="list">
        {[...scenarioRules, ...bookRules].map((r) => (
          <li key={r.id}>
            {r.description}{' '}
            <a href={issueUrl(r.origin)} target="_blank" rel="noopener noreferrer">
              #{r.origin}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
