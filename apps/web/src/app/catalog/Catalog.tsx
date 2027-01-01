import { WORLD_KIND_IDS } from '@cartagraph/core/world/world.ts';
import { WORLD_ARTS } from '../../components/world/arts.ts';
import { AimGuide } from '../../components/guide/AimGuide.tsx';
import { Help } from '../../components/guide/Help.tsx';
import { StoryGuide } from '../../components/guide/StoryGuide.tsx';
import { SCENE_ARTS } from '../../components/scene/arts.ts';
import { SceneCard } from '../../components/scene/SceneCard.tsx';
import { SkillDemo } from './SkillDemo.tsx';
import { ModalDemo } from './ModalDemo.tsx';
import { WorldLooks } from '../../components/world/WorldLooks.tsx';
import { WorldArt } from '../../components/world/WorldArt.tsx';
import { BlankFace } from '../../components/card/BlankFace.tsx';
import { CardView } from '../../components/card/CardView.tsx';
import { EndCardView } from '../../components/card/EndCardView.tsx';
import { Glyph } from '../../components/glyph/Glyph.tsx';
import { GLYPH_NAMES, GLYPHS } from '../../components/glyph/glyphs.ts';
import { BirthView } from '../../components/card/BirthView.tsx';
import { KeepsakeView } from '../../components/card/KeepsakeView.tsx';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { CreditList } from '../../components/credit/CreditList.tsx';
import { Credits } from '../../components/credit/Credits.tsx';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { FACE_IDS, FACES } from '../../components/face/faces.ts';
import { Portrait } from '../../components/face/Portrait.tsx';
import { KindMark } from '../../components/kind/KindMark.tsx';
import { KIND_IDS, KINDS } from '../../components/kind/kinds.ts';
import { CompanionLicense } from '../../components/license/CompanionLicense.tsx';
import { EquipCard } from '../../components/card/EquipCard.tsx';
import { GearList } from '../../components/license/GearList.tsx';
import { startingGear } from '@cartagraph/core/game/party/gear.ts';
import { HandScroll } from '../../components/hand/HandScroll.tsx';
import { License } from '../../components/license/License.tsx';
import { LicenseHead } from '../../components/license/LicenseHead.tsx';
import { LicenseSwitch } from '../../components/license/LicenseSwitch.tsx';
import { PartyBar } from '../../components/party/PartyBar.tsx';
import { PartyStrip } from '../../components/party/PartyStrip.tsx';
import { Trail } from '../../components/trail/Trail.tsx';
import { TrailDetail } from '../../components/trail/TrailDetail.tsx';
import { FieldCard } from '../../components/field/FieldCard.tsx';
import { FieldLine } from '../../components/field/FieldLine.tsx';
import { PlayedCard } from '../../components/trail/PlayedCard.tsx';
import { TrailStop } from '../../components/trail/TrailStop.tsx';
import { FateLines } from '../../components/trail/FateLines.tsx';
import { BattleRounds } from '../../components/trail/BattleRounds.tsx';
import { PlaceCard } from '../../components/party/PlaceCard.tsx';
import { PARTY, TO_HAND } from '../../components/party/places.ts';
import { GiveBack } from '../../components/form/GiveBack.tsx';
import { SentStatus } from '../../components/SentStatus.tsx';
import { GrowField } from '../../components/form/GrowField.tsx';
import { LinesField } from '../../components/form/LinesField.tsx';
import { NumberField } from '../../components/form/NumberField.tsx';
import { fillText } from '@cartagraph/core/card/character.ts';
import { BlankCard } from '../../features/play/hand/BlankCard.tsx';
import { PrBar } from '../../components/form/PrBar.tsx';
import { QuestCard } from '../../components/quest/QuestCard.tsx';
import { Tabs } from '../../components/tabs/Tabs.tsx';
import { Pick } from '../../components/pick/Pick.tsx';
import { End } from '../../features/play/end/End.tsx';
import { exitOf } from '../../features/play/end/exit.ts';
import { Outcome } from '../../features/play/scene/Outcome.tsx';
import { FACE_LOOKS, PLAIN_FACES } from '../../components/face/looks.ts';
import { MarkList } from '../../components/mark/MarkList.tsx';
import { MessageText } from '../../components/talk/MessageText.tsx';
import { Talk } from '../../components/talk/Talk.tsx';
import { sceneLogOf } from '@cartagraph/core/game/footprint/log.ts';
import { Prose } from '../../features/play/scene/Prose.tsx';
import { book, coming, world } from '../data.ts';
import { HandDemo } from './HandDemo.tsx';
import {
  cardsByKind,
  fieldSample,
  finishedTrail,
  firstLast,
  firstStep,
  duringSample,
  sampleCharacter,
  sampleHand,
  sampleScenario,
  sampleActions,
  startedPlay,
  sampleBeat,
} from './sample.ts';

const fill = (t: string) => fillText(t, book, sampleCharacter);
const noop = () => undefined;

/** 部品を足したら、ここにも足す（tests/catalog.test.ts が見張る）。機能をまたいで並べるので、app に置く */
export function Catalog() {
  return (
    <section className="catalog">
      <h1>見本帳</h1>
      <p className="lead">画面の部品を、本物で並べたもの。見た目の相談はここを見ながら。</p>

      <h2>カード（種類ごと）</h2>
      <div className="hand">
        {cardsByKind.map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>

      <h2>種類と特徴のアイコン</h2>
      <p className="lead">種類のアイコンは、対応する能力値にも付ける。魅力だけは別の絵：</p>
      <div className="catalog-kinds">
        {GLYPH_NAMES.map((g) => (
          <Glyph key={g} of={g} alone />
        ))}
      </div>
      <CreditList credits={Object.values(GLYPHS).map((g) => g.credit)} />
      <p className="lead">特徴のカード（能力値が上がるものは、アイコンが2つ）：</p>
      {/* 並べ方は components/card/Marks.tsx */}
      <div className="hand">
        {book.features?.stubborn ? <CardView card={book.features.stubborn} /> : null}
      </div>

      <h2>出せるカード・行動カード（判定しないもの・するもの）</h2>
      <div className="hand">
        {sampleHand[1] ? <CardView card={sampleHand[1]} onPlay={noop} /> : null}
        {/* 見出しの行を出すかは components/card/CardTop.tsx */}
        {sampleActions.map((c) => (
          <CardView key={c.id} card={c} onPlay={noop} />
        ))}
      </div>

      <h2>白紙のカード</h2>
      <BlankCard play={startedPlay} trail={[]} hand={sampleHand} />
      <p className="lead">手札の端に持つときの面：</p>
      <div className="hand">
        <BlankFace />
      </div>
      <p className="lead">送っている途中・送れなかった・送ったとき（気づき・文の直しも同じ）：</p>
      <SentStatus sent={{ at: 'idle' }} pending />
      <SentStatus sent={{ at: 'error', message: 'したいことを書いてください' }} pending={false} />
      <SentStatus sent={{ at: 'done', number: 42, url: '#/catalog' }} pending={false} />
      <GiveBack handed="洞窟の入口に、罠をしかける" now="" onBack={() => undefined} />

      <h2>選ぶカード（シナリオ・冒険者）</h2>
      <div className="hand">
        <QuestCard quest={sampleScenario} onChoose={noop} />
        <ChoiceCard
          top="冒険者"
          picture={<Portrait art={FACES.woman} />}
          name={sampleCharacter.name}
          text="選んでいるカード"
          note="リーダー"
          chosen
          onChoose={noop}
        />
        {coming[0] ? (
          <ChoiceCard top="準備中" name={coming[0].title} text={coming[0].summary} />
        ) : null}
      </div>

      <p className="lead">結末カード（結末と、掲示板の貼り紙に出す）：</p>
      <div className="hand">
        <EndCardView end="合格" title={sampleScenario.title} note="2026/12/24" />
      </div>

      <p className="lead">はじめに選ぶ特徴のカード（受付と冒険者証に出す）：</p>
      <div className="hand">
        {book.births.slice(0, 1).map((b) => (
          <BirthView key={b.id} birth={b} />
        ))}
      </div>
      <p className="lead">思い出のカード（結末と冒険者証に出す）：</p>
      <div className="hand">
        <KeepsakeView
          card={{ id: 'k', name: '初めての洞窟', text: '灯りを持って、奥まで歩いた。' }}
        />
      </div>

      <h2>依頼の種別</h2>
      <p className="lead">白黒2色のアイコン。貼り紙の題の下と、依頼のカードの上の段に出す：</p>
      <div className="catalog-kinds">
        {KIND_IDS.map((k) => (
          <KindMark key={k} kind={k} size="large" />
        ))}
        <KindMark kind={sampleScenario.kind} moods={['共闘', '夜の森']} size="large" />
      </div>
      <p className="lead">利用素材（貼り紙のいちばん下から開く）：</p>
      <CreditList credits={KIND_IDS.map((k) => KINDS[k].credit)} />

      <h2>冒険者の顔</h2>
      <p className="lead">
        登録と、冒険者証の「顔を変える」で選ぶ。利用素材は冒険者証の下から開く：
      </p>
      <FacePicker onPick={noop} />
      <Credits credits={FACE_IDS.map((f) => FACES[f].credit)} />

      <p className="lead">
        台詞の「ネル（笑顔）：「…」」で選ぶ、仮の表情（先頭の2つは、書かないとき）：
      </p>
      <div className="catalog-kinds">
        {[PLAIN_FACES, ...Object.values(FACE_LOOKS)]
          .flatMap((looks) => Object.values(looks))
          .map((a) => a && <img key={a.credit.name} src={a.icon} alt={a.credit.name} width={64} />)}
      </div>

      <h2>世界観カードの絵</h2>
      <p className="lead">カードの種類ごとに1つ。カードごとの絵が無いときに出す：</p>
      <div className="catalog-kinds">
        {WORLD_KIND_IDS.map((kind) => (
          <WorldArt key={kind} card={{ id: '', kind }} />
        ))}
      </div>
      <p className="lead">表情のある NPC では、詳しい窓に並ぶ：</p>
      <WorldLooks card={{ id: 'nel' }} />
      <CreditList credits={Object.values(WORLD_ARTS).map((a) => a.credit)} />

      <h2>シーンカード</h2>
      <p className="lead">「シナリオ編集」のボードに並ぶ。絵は、シーンの種別ごとに1つ：</p>
      <div className="catalog-kinds">
        <SceneCard id="" beat={sampleBeat} cast={world.cards.slice(0, 7)} changed onPick={noop} />
        <SceneCard
          id=""
          beat={{ ...sampleBeat, end: true }}
          cast={[]}
          changed={false}
          onPick={noop}
        />
      </div>
      <CreditList credits={Object.values(SCENE_ARTS).map((a) => a.credit)} />
      <p className="lead">書くときの助け：</p>
      <Help about="話の組み立て">
        <StoryGuide />
      </Help>
      <Help about="目的と終了条件">
        <AimGuide />
      </Help>

      <h2>タブ</h2>
      <Tabs
        tabs={[
          { id: 'about', label: '依頼の説明' },
          { id: 'flow', label: 'シーンの流れ' },
          { id: 'off', label: '押せないタブ' },
        ]}
        at="about"
        off={['off']}
        onPick={noop}
      />

      <h2>窓</h2>
      {/* components/modal/Modal.tsx の見本 */}
      <ModalDemo />

      <h2>パーティー</h2>
      <p className="lead">
        冒険のあいだ、画面のいちばん下に並べる（いちばん多い4人と、長い名前）：
      </p>
      <PartyBar
        people={[
          { name: 'リオ', art: FACES.man, vitals: ['HP 10／12'] },
          { name: 'アレクサンドリーナ', art: FACES.woman, vitals: ['HP 6／8', 'MP 10／12'] },
          { name: 'ミオ', art: FACES.woman, vitals: ['HP 0／9'] },
          { name: 'カイ', vitals: ['HP 9／9'] },
        ]}
        onWho={noop}
      />
      <p className="lead">二手に分かれているあいだは、いない人を薄くして、居場所を出す：</p>
      <PartyBar
        people={[
          { name: 'リオ', art: FACES.man, vitals: ['HP 10／12'] },
          { name: 'ミオ', art: FACES.woman, vitals: ['HP 9／9'], away: '旧市街' },
        ]}
        onWho={noop}
      />
      <p className="lead">酒場で「パーティー」のカードを押すと、顔ぶれが開く：</p>
      <PartyStrip book={book} party={[sampleCharacter]} onWho={noop} />
      <p className="lead">二手に分かれるときは、同じカードで組を選ぶ：</p>
      <PartyStrip
        book={book}
        party={[sampleCharacter, sampleCharacter]}
        chosen={[0]}
        topOf={(at) => (at === 0 ? '裏庭へ' : '階段へ')}
        onWho={noop}
      />
      <div className="tall places is-low">
        <PlaceCard art={PARTY} open onPut={noop} />
        <PlaceCard art={TO_HAND} onPut={noop} />
      </div>

      <h2>冒険者証</h2>
      <p className="lead">上の段（納屋裏では、顔を変えられる）：</p>
      <LicenseHead
        top="冒険者証"
        name="見本"
        meta="生まれと職業"
        face="man"
        arts={FACES}
        onFace={noop}
      />
      <p className="lead">だれのものかを切り替える顔のカード：</p>
      <LicenseSwitch
        people={[
          { top: 'リーダー', name: 'リオ', art: FACES.man },
          { top: 'パーティー', name: 'ミオ', art: FACES.woman },
          { top: '控え', name: 'カイ' },
        ]}
        at={0}
        onPick={noop}
      />
      <License book={book} character={sampleCharacter} epithet="物語の勇者" />
      <p className="lead">遊んでいる途中に開いたとき（仲間・持ち物と傷も見せる）：</p>
      <License
        book={book}
        character={sampleCharacter}
        during={duringSample}
        now={{ hp: 1, mp: 0 }}
      />

      <p className="lead">装備のカード（#111）：</p>
      <div className="hand">
        {startingGear(book, sampleCharacter).map((g) => (
          <EquipCard key={g.id} equip={g} />
        ))}
      </div>
      <p className="lead">装備と袋。遊んでいる途中は、ここで付け外しする：</p>
      <GearList gear={startingGear(book, sampleCharacter)} control={{ onToggle: noop }} />

      <p className="lead">仲間の冒険者証だけ：</p>
      {duringSample.met[0] ? <CompanionLicense met={duringSample.met[0]} /> : null}

      <SkillDemo />

      <h2>シーンの描写と、カードを出した結果</h2>
      {firstLast ? (
        <Outcome last={firstLast}>
          <Prose lines={firstLast.outcome.text} fill={fill} />
        </Outcome>
      ) : null}
      <p className="lead">下の窓の文（話す人がいるとき・語り）：</p>
      <p>
        <MessageText kind="line" text="ネル：「きょうの依頼は、これだけです」" />
      </p>
      <p>
        <MessageText kind="line" text="雨があがった朝。" />
      </p>
      <p>
        <MessageText kind="line" text="ネル（驚き）［びっくり］：「それ、わたしの……」" />
      </p>
      <p>
        <MessageText kind="line" text="旅の人［♪］：「絵の無い人にも、マークは付く」" />
      </p>
      <p className="lead">感情マーク（components/mark/Mark.tsx）：</p>
      <MarkList />
      {/* アイコンは components/talk/Speaker.tsx */}
      <Talk
        lines={sceneLogOf(firstStep).map((l) => ({ ...l, text: fill(l.text) }))}
        party={[sampleCharacter]}
      />

      <h2>直したものを PR にする</h2>
      <PrBar
        label="直しを PR にする"
        changed={false}
        content={{}}
        problemCount={0}
        open={() => Promise.reject(new Error())}
      />

      <h2>見つけたカードを選ぶ</h2>
      <Pick name="見本" cards={sampleHand.slice(0, 2)} kept={undefined} onKeep={noop} />

      <h2>結末と旅路ボード</h2>
      <End
        card={{ end: '合格', title: '洞窟の実地試験' }}
        trail={finishedTrail}
        joined={[]}
        lost={[]}
        offers={[]}
        grants={[]}
        keepings={[]}
        kept={{}}
        onAdopt={noop}
        onAgain={noop}
        exit={exitOf(false)}
        onBack={noop}
      />

      <p className="lead">
        旅路ボードだけ（「冒険の記憶」でも使う）と、いまいる場所、そこで起きたこと、戦闘のラウンド：
      </p>
      <Trail trail={finishedTrail} />
      {finishedTrail[0] ? (
        <>
          <TrailStop scene={finishedTrail[0]} here open={false} onOpen={noop} />
          <TrailDetail scene={finishedTrail[0]} />
        </>
      ) : null}
      {sampleHand[1] ? <PlayedCard card={sampleHand[1]} /> : null}
      <p className="lead">場のカード。表と、裏返った面：</p>
      <div className="hand">
        <FieldCard face={fieldSample.front} />
        <FieldCard face={fieldSample.back} back />
      </div>
      <ul className="trail-played">
        <FieldLine field={fieldSample} />
      </ul>
      <BattleRounds
        rounds={[{ round: 1, lines: ['リオの殴る！', '狼に3のダメージ'] }]}
        features=""
      />
      <FateLines lines={['リオは、命をつなぎとめた']} />

      <h2>手札</h2>
      <p className="lead">
        触れる。指で左右に送り、カードを選ぶと持ち上がり、「出す」で場に置かれる。カードを上へはじいても出せる。「手札に戻す」でやり直せる。
      </p>
      <HandDemo hand={HandScroll} />

      <h2>書く欄</h2>
      <p className="lead">段落を1行ずつ書く欄（「シナリオ編集」で使う）：</p>
      <LinesField
        label="シーンの描写"
        lines={['ギルドの受付は、朝から混んでいた。', '奥の机で、試験官が手招きしている。']}
        onChange={noop}
      />
      <p className="lead">一言を書く欄（書いた分だけ伸びる）：</p>
      <GrowField
        label="シーンの目的"
        value="こわい相手に、自分なりのやり方で向き合い、庭の奥へ進むことを決める"
        onChange={noop}
      />
      <p className="lead">数を入れる欄（HP・ダメージ・目標値など）：</p>
      <div className="field-row">
        <NumberField label="HP" value={6} min={1} onChange={noop} />
      </div>
    </section>
  );
}
