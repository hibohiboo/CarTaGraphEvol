export function LongText({ label, text }: { label: string; text: string | undefined }) {
  if (!text) return null;
  return (
    <>
      <p className="lbl">{label}</p>
      <p className="long">{text}</p>
    </>
  );
}
