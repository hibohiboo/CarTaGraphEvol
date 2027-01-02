import './skill.css';

/** 結末で見せるのは、ここまで。レベルは、冒険の合間に一人ずつ上げる（#454） */
export function Growth({
  xp,
  ready,
}: {
  /** 前にもらった結末カードなら 0 */
  xp: number;
  /** レベルを上げられる人の名前 */
  ready: string[];
}) {
  return (
    <>
      <p className="joined">
        {xp > 0
          ? `全員が、経験点を${String(xp)}もらった。`
          : '前にもらった結末カードなので、経験点は増えない。'}
      </p>
      {ready.length > 0 ? (
        <p className="rise-gain">{ready.join('・')}は、レベルを上げられる。</p>
      ) : null}
    </>
  );
}
