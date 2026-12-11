import type { Act, CharacterBook } from '@cartagraph/core/card/types.ts';
import { Heading } from './Heading.tsx';

/** 技の1行：系統・カウント・ダメージと、払うもの */
const actLine = (a: Act): string =>
  [
    `${a.kind}・${String(a.count)}カウント・ダメージ ${String(a.damage)}`,
    a.all ? '敵の全員に' : '',
    a.sure ? '必ず当たる' : '',
    a.mp ? `MP ${String(a.mp)} を払う` : '',
    a.hp ? `HP ${String(a.hp)} を払う` : '',
  ]
    .filter(Boolean)
    .join('・');

/**
 * ルールブックの戦闘の節（#104）。職業の技は data/character.json が正なので、写さずに読んで並べる。
 * 決まりの理由は docs/decisions/0032
 */
export function BattleRules({ book }: { book: CharacterBook }) {
  return (
    <>
      <Heading id="battle" level={3} />
      <p>
        戦闘の場面に入ると、戦闘が始まる。冒険者と、いっしょに戦う仲間、敵が、カウントで手番を取り合う。
      </p>
      <ol>
        <li>
          ラウンドの初めに、みな速さの分のカウントを持つ。カウントのいちばん大きい者が手番を取る（同じなら、冒険者・仲間・敵の順）。
        </li>
        <li>
          手番には行動を1つして、そのカウントを払う。カウントが残っていれば、残りより重い行動もしてよい。
        </li>
        <li>全員のカウントが0以下になったら、ラウンドが終わり、次のラウンドになる。</li>
      </ol>
      <p>
        戦闘の盤には、戦う者ごとにカウントの帯が出る。左が10、右が−5で、点が左にいる者から動く。敵の
        HP
        は数字では見えず、「無傷」「傷を負った」「傷が深い（半分以下）」「虫の息（四分の一以下）」の様子と色でわかる。戦闘のあいだ場面の文は隠れるので、「読み返す」で読む。
      </p>
      <p>
        自分の手番には、職業の技の札を出す。敵を押すと、狙う相手を選べる。当てるには、2d6
        に技の系統の能力値を足し、敵の回避以上を出す。敵と仲間の攻撃は、振らずに当たる。敵はいちばん
        HP の多い相手を、仲間はいちばん HP の少ない敵を狙う。
      </p>
      <p>
        指示できる仲間もいる。その仲間の手番が来たら、手札の代わりに仲間の行動の札が並ぶので、敵を押して狙いを選び、行動を出す。「かばう」をした仲間は、次の自分の手番まで、敵の攻撃を引き受ける。
      </p>
      <p>
        敵がみな倒れたら勝ち、HP
        が0になったら負け（死にはしない）。逃げられる戦闘なら、「逃げる」で4カウントを払って逃げられる。どれでも、シナリオの決めた場面へ進む。HP
        と MP は、戦闘のあとも持ち越す。
      </p>
      <ul className="list">
        {book.jobs.map((j) => (
          <li key={j.id}>
            <b>{j.name}</b>（速さ {j.speed}）
            <ul>
              {j.acts.map((id) => {
                const a = book.acts[id];
                return a ? (
                  <li key={id}>
                    {a.name}：{actLine(a)}
                  </li>
                ) : null;
              })}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
