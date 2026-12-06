import { BlankFace } from '../../components/BlankFace.tsx';
import { CardView } from '../../components/CardView.tsx';
import { ChoiceCard } from '../../components/ChoiceCard.tsx';
import { HandDrawer } from '../../components/HandDrawer.tsx';
import { HandFan } from '../../components/HandFan.tsx';
import { HandScroll } from '../../components/HandScroll.tsx';
import { cardOf } from '../../domain/card/character.ts';
import { currentBeat, fillText } from '../../domain/game/play.ts';
import { License } from '../../features/home/License.tsx';
import { BlankCard } from '../../features/play/BlankCard.tsx';
import { End } from '../../features/play/End.tsx';
import { Outcome } from '../../features/play/Outcome.tsx';
import { Prose } from '../../features/play/Prose.tsx';
import { book, coming } from '../data.ts';
import { HandDemo } from './HandDemo.tsx';
import {
  cardsByKind,
  finishedPlay,
  firstStep,
  sampleCharacter,
  sampleHand,
  sampleScenario,
  startedPlay,
} from './sample.ts';

const fill = (t: string) => fillText(t, book, sampleCharacter);
const noop = () => undefined;

/**
 * 見本帳：画面の部品を、本物のコンポーネントで並べる（#10）。
 * 見た目の認識を合わせる場所。部品を足したら、ここにも足す（tests/catalog.test.ts が見張る）。
 * 機能をまたいで並べるので、組み合わせ役の app に置く。
 */
export function Catalog() {
  const scene = currentBeat(startedPlay).sceneCards[0];
  const tried = sampleHand[0];
  const origin = book.origins[0];
  return (
    <section className="catalog">
      <h1>見本帳</h1>
      <p className="lead">画面の部品を、本物で並べたもの。見た目の相談はここを見ながら。</p>

      <h2>札（系統ごと）</h2>
      <div className="hand">
        {cardsByKind.map((c) => (
          <CardView key={c.id} card={c} />
        ))}
      </div>

      <h2>出せる札・場面の札・もう出した札</h2>
      <div className="hand">
        {sampleHand[1] ? <CardView card={sampleHand[1]} onPlay={noop} /> : null}
        {scene ? (
          <CardView card={scene.card} label={`場面の札・${scene.card.kind}`} onPlay={noop} />
        ) : null}
        {tried ? (
          <CardView card={tried} disabled note="この場面では、もう出した" onPlay={noop} />
        ) : null}
      </div>

      <h2>白紙の札</h2>
      <BlankCard play={startedPlay} hand={sampleHand} />
      <p className="lead">手札の端に持つときの面：</p>
      <div className="hand">
        <BlankFace />
      </div>

      <h2>選ぶ札（生まれ・得意・シナリオ）</h2>
      <div className="hand">
        {origin ? (
          <ChoiceCard
            top="生まれ"
            name={origin.name}
            text={origin.text}
            note={origin.cards.map((id) => cardOf(book, id).name).join('・')}
            onChoose={noop}
          />
        ) : null}
        <ChoiceCard
          top="シナリオ"
          name={sampleScenario.title}
          text={sampleScenario.summary}
          onChoose={noop}
        />
        {coming[0] ? (
          <ChoiceCard top="準備中" name={coming[0].title} text={coming[0].summary} />
        ) : null}
      </div>

      <h2>冒険者証</h2>
      <License book={book} character={sampleCharacter} />

      <h2>場面の文と、札を出した結果</h2>
      {firstStep.last ? (
        <Outcome card={firstStep.last.card} outcome={firstStep.last.outcome} fill={fill} />
      ) : null}
      <div className="text">
        <Prose lines={currentBeat(firstStep).text} fill={fill} />
      </div>

      <h2>結末と足跡</h2>
      <End play={finishedPlay} onAgain={noop} onBack={noop} />

      <h2>手札の見せ方（#11 の案）</h2>
      <p className="lead">
        どれも触れる。札を選ぶと持ち上がり、「出す」で場に置かれる。「手札に戻す」でやり直せる。
      </p>
      <h3>案A 扇</h3>
      <p className="lead">
        手に持っている感じが強い。札が重なるので、名前は選ぶまで一部しか見えない。
      </p>
      <HandDemo hand={HandFan} />
      <h3>案B 横にめくる</h3>
      <p className="lead">1枚ずつよく読める。全部を一度に見渡せず、指で送る。</p>
      <HandDemo hand={HandScroll} />
      <h3>案C 引き出し</h3>
      <p className="lead">物語を広く読める。出すときに、引き出す手間が1回増える。</p>
      <HandDemo hand={HandDrawer} />
    </section>
  );
}
