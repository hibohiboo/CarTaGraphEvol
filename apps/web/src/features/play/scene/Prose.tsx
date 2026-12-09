/** 物語の文。{名前} などは fill で置き換える */
export function Prose({ lines, fill }: { lines: string[]; fill: (t: string) => string }) {
  // 同じ文が2度出ることもあるので、順番も key に入れる
  return lines.map((t, i) => <p key={`${String(i)}:${t}`}>{fill(t)}</p>);
}
