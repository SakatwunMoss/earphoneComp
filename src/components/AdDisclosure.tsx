/** ヘッダー直下に全ページで出す広告表記。 */
export function AdDisclosureBar() {
  return (
    <p
      role="note"
      className="border-b border-gray-200 bg-white px-2 py-1.5 text-center text-xs leading-normal text-gray-700"
    >
      当サイトはアフィリエイト広告(PR)を利用しています
    </p>
  );
}

/** アフィリエイトの購入ボタンのそばに置く小さな表示。 */
export function PrLabel() {
  return (
    <span className="inline-block rounded border border-gray-400 px-1 text-xs font-medium leading-4 text-gray-700">
      PR
    </span>
  );
}
