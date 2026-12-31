/** 二手に分かれているあいだは、題の上に場所を出す（#419） */
export function SceneTitle({ title, place }: { title: string; place: string | undefined }) {
  return (
    <>
      {place === undefined ? null : <p className="place-now">{place}</p>}
      <h1>{title}</h1>
    </>
  );
}
