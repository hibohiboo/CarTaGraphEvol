import './skill.css';

/** 結末で見せるのは、ここまで。増えた技は、冒険の合間に一人ずつ見る（#454） */
export function Growth({
  xp,
  risen,
}: {
  /** 前にもらった結末カードなら 0 */
  xp: number;
  /** レベルが上がった人 */
  risen: { name: string; level: number }[];
}) {
  return (
    <>
      <p className="joined">
        {xp > 0
          ? `全員が、経験点を${String(xp)}もらった。`
          : '前にもらった結末カードなので、経験点は増えない。'}
      </p>
      {risen.length > 0 ? (
        <section className="growth" aria-label="レベルが上がった人">
          <h2>レベルが上がった</h2>
          <p className="risen">
            {risen.map(({ name, level }) => (
              <span key={name}>
                {name}　<b>レベル {level}</b>
              </span>
            ))}
          </p>
        </section>
      ) : null}
    </>
  );
}
