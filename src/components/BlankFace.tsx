import './card.css';

/** 手札の端に持つ白紙の札の面。出すと、手札に無いことを書いて提案にする */
export function BlankFace({ onPlay }: { onPlay?: () => void }) {
  return (
    <button type="button" className="card k-blank" onClick={onPlay} disabled={!onPlay}>
      <span className="card-top">
        <i>白</i>白紙の札
      </span>
      <span className="card-name">手札に無いことをする</span>
      <span className="card-text">書いて出すと、作者への提案になる。</span>
    </button>
  );
}
