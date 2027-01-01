/** GitHub の画面で送らなかったときのために、渡した文を欄へ戻す（#437） */
export function GiveBack({
  handed,
  now,
  onBack,
}: {
  handed: string;
  now: string;
  onBack: (text: string) => void;
}) {
  if (!handed || now) return null;
  return (
    <button
      type="button"
      className="secondary"
      onClick={() => {
        onBack(handed);
      }}
    >
      書いた文を戻す
    </button>
  );
}
