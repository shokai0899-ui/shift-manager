/** 画面ヘッダーの共通形（タイトル／補足／状態行）。 */
export default function PageHeader({
  title,
  subtitle,
  note,
}: {
  title: string;
  subtitle?: string;
  note?: string;
}) {
  return (
    <header className="mb-4">
      <h1 className="text-lg font-bold">{title}</h1>
      {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
      {note && <p className="mt-1 text-xs text-zinc-500">{note}</p>}
    </header>
  );
}
