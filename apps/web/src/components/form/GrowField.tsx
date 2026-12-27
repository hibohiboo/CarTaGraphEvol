import './form.css';

/** 一言を書く欄（#249）。長くても全部読めるように、書いた分だけ伸びる。改行は入れない */
export function GrowField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field-block">
      <span className="field-label">{label}</span>
      <textarea
        className="grow"
        rows={1}
        value={value}
        onKeyDown={(e) => {
          // 改行を入れてから消すと、カーソルが文の終わりへ飛ぶ。変換を決める Enter は止めない
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault();
        }}
        onChange={(e) => {
          onChange(e.target.value.replaceAll('\n', ''));
        }}
      />
    </label>
  );
}
