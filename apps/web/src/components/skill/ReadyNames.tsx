import rise from './rise.svg';
import './skill.css';

/** レベルを上げられる人。文で説明せず、印と名前だけを出す（#454） */
export function ReadyNames({ names }: { names: string[] }) {
  return names.length > 0 ? (
    <section className="ready-names" aria-label="レベルを上げられる人">
      <img src={rise} alt="" aria-hidden /> {names.join('・')}
    </section>
  ) : null;
}
