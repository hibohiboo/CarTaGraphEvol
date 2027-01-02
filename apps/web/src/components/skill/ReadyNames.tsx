import './skill.css';

/** レベルを上げられる人。文で説明せず、印と名前だけを出す（#454） */
export function ReadyNames({ names }: { names: string[] }) {
  return names.length > 0 ? (
    <section className="ready-names" aria-label="レベルを上げられる人">
      <span aria-hidden>▲</span> {names.join('・')}
    </section>
  ) : null;
}
