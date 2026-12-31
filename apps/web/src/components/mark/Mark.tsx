import { isPair, isSymbol, MARKS } from './marks.ts';
import './mark.css';

/** アイコンの右上に重ねる。無い名前は、検査で知らせるので、何も出さない */
export function Mark({ name }: { name: string }) {
  const art = MARKS[name];
  if (art) return <img className="mark" src={art.icon} alt="" />;
  if (!isSymbol(name)) return null;
  return <span className={isPair(name) ? 'mark is-pair' : 'mark'}>{name}</span>;
}
