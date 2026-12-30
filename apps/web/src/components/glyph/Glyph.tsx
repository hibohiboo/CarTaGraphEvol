import { type GlyphName, GLYPHS } from './glyphs.ts';
import './glyph.css';

/** alone は、横に名前を書かないとき。読み上げでも何の印か分かるようにする */
export function Glyph({ of, alone }: { of: GlyphName; alone?: boolean }) {
  const { label, icon } = GLYPHS[of];
  const mask = `url("${icon}")`;
  return (
    <span
      className={`glyph k-${of}`}
      title={label}
      {...(alone ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <span style={{ maskImage: mask, WebkitMaskImage: mask }} />
    </span>
  );
}
