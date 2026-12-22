import { useEffect, useRef } from 'react';
import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import { CreditList } from '../../components/kind/CreditList.tsx';
import { KindMark } from '../../components/kind/KindMark.tsx';
import { KINDS } from '../../components/kind/kinds.ts';

/**
 * 貼り紙（#183）：貼り紙のページで選んだ依頼を、羊皮紙の貼り紙に広げて、詳しく読ませる。
 * 受けられない依頼（人数が合わない・準備中）も読めるが、「受ける」は押せず、わけを出す。
 * 題の下に依頼の種別のアイコン。使った素材（作者・利用規約）は、ふだん閉じておき、いちばん下から開く（#185）
 */
export function Poster({
  top,
  title,
  summary,
  kind,
  note,
  why,
  onAccept,
  onClose,
}: {
  top: string;
  title: string;
  summary: string;
  kind: ScenarioKind;
  /** 遊べる人数など */
  note: string;
  /** 受けられないわけ。受けられるなら空 */
  why: string;
  onAccept: (() => void) | undefined;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // 開いたら、ほかを押せない窓として出す。Esc で閉じても onClose が呼ばれる
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="poster" aria-label={title} onClose={onClose}>
      <span className="poster-pin" aria-hidden />
      <p className="poster-top">{top}</p>
      <h2 className="poster-title">{title}</h2>
      <p className="poster-kind">
        <KindMark kind={kind} size="large" />
      </p>
      <p className="poster-summary">{summary}</p>
      {note ? <p className="poster-note">{note}</p> : null}
      {why ? <p className="poster-why">{why}</p> : null}
      <div className="poster-actions">
        <button type="button" disabled={!onAccept} onClick={onAccept}>
          この依頼を受ける
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          貼り紙に戻す
        </button>
      </div>
      <details className="poster-credits">
        <summary>使った素材</summary>
        <CreditList credits={[KINDS[kind].credit]} />
      </details>
    </dialog>
  );
}
