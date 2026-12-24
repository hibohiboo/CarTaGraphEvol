import { useEffect, useRef } from 'react';
import type { Fact } from '@cartagraph/core/scenario/facts.ts';
import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { EndCardView } from '../../components/card/EndCardView.tsx';
import { dayOf } from '../../lib/day.ts';
import { Credits, reveal } from '../../components/credit/Credits.tsx';
import { KindMark } from '../../components/kind/KindMark.tsx';
import { KINDS } from '../../components/kind/kinds.ts';
import './poster.css';

/**
 * 貼り紙（#183）：掲示板で選んだ依頼を、羊皮紙の貼り紙に広げて、詳しく読ませる。
 * 受けられない依頼（人数が合わない・済んだ・準備中）も読めるが、「受ける」は押せない。わけは短く書き、？を押すと案内を出す。
 * 題の下に依頼の種別のアイコン。利用素材（作者・利用規約）は、ふだん閉じておき、いちばん下から開く（#185）。
 * 長い依頼では中身だけがスクロールし、ボタンはいつも見える
 */
export function Poster({
  top,
  title,
  summary,
  kind,
  moods,
  facts,
  deadly,
  done,
  endings,
  why,
  onAccept,
  onClose,
}: {
  top: string;
  title: string;
  summary: string;
  kind: ScenarioKind;
  moods?: string[] | undefined;
  /** 人数・戦闘・長さ（#187）。準備中なら空 */
  facts: Fact[];
  /** 命の危険があるか（#209） */
  deadly?: boolean | undefined;
  /** 済んだ依頼か（#211）と、酒場にある、この依頼の結末カード */
  done?: boolean;
  endings?: EndCard[];
  /** 受けられないわけ（short）と、？を押すと出る案内（help） */
  why?: { short: string; help: string } | undefined;
  onAccept: (() => void) | undefined;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // 開いたら、ほかを押せない窓として出す。Esc で閉じても onClose が呼ばれる。
  // 何もしないとボタンにフォーカスが移り、そこまでスクロールしてしまうので、題に移す
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    heading.current?.focus();
  }, []);
  return (
    <dialog ref={ref} className="poster" aria-label={title} onClose={onClose}>
      <div className="poster-paper">
        <span className="poster-pin" aria-hidden />
        {done ? <span className="poster-done">済</span> : null}
        <div className="poster-body">
          <p className="poster-top">{top}</p>
          <h2 ref={heading} tabIndex={-1} className="poster-title">
            {title}
          </h2>
          <p className="poster-kind">
            <KindMark kind={kind} moods={moods} size="large" />
          </p>
          <p className="poster-summary">{summary}</p>
          {facts.length > 0 ? (
            <dl className="poster-facts">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}：</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {deadly ? <p className="poster-deadly">命の危険あり</p> : null}
          {endings?.length ? (
            <div className="poster-ends">
              {endings.map((c) => (
                <EndCardView key={c.beat} end={c.end} note={dayOf(c.at)} />
              ))}
            </div>
          ) : null}
          {why ? (
            <details className="poster-why" onToggle={reveal}>
              <summary>
                {why.short}
                <span className="poster-help" aria-label="どうすればいいか">
                  ？
                </span>
              </summary>
              {why.help}
            </details>
          ) : null}
          <Credits credits={[KINDS[kind].credit]} />
        </div>
        <div className="poster-actions">
          <button type="button" className="secondary" onClick={onClose}>
            掲示板に戻す
          </button>
          <button type="button" disabled={!onAccept} onClick={onAccept}>
            この依頼を受ける
          </button>
        </div>
      </div>
    </dialog>
  );
}
