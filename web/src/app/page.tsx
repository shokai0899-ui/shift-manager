import Link from "next/link";
import { period } from "@/lib/mock";

const LINKS = [
  { href: "/requests", title: "希望提出", desc: "入れる日・NGを入力する", icon: "📝" },
  { href: "/board", title: "割当ボード", desc: "自動割当→手直し→確定（管理者）", icon: "🗂️" },
  { href: "/shifts", title: "確定シフト", desc: "みんなのシフトを確認する", icon: "📅" },
  { href: "/payroll", title: "給料見込み", desc: "確定ベースの支給見込み", icon: "💰" },
];

export default function Home() {
  return (
    <div className="space-y-5 p-4">
      <header className="pt-2">
        <h1 className="text-xl font-bold">シフト管理</h1>
        <p className="text-sm text-zinc-500">バイト先シフト管理ツール（デモ）</p>
      </header>

      <div className="rounded-lg bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
        対象期間 <span className="font-semibold">{period.label}</span>
      </div>

      <ul className="space-y-3">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="flex items-center gap-3 rounded-xl border border-zinc-200 p-4 transition-colors hover:bg-zinc-50"
            >
              <span className="text-2xl">{l.icon}</span>
              <span className="flex-1">
                <span className="block font-semibold">{l.title}</span>
                <span className="block text-xs text-zinc-500">{l.desc}</span>
              </span>
              <span className="text-zinc-300">›</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-center text-xs text-zinc-400">
        デモ版：ログインなし・データはダミーです
      </p>
    </div>
  );
}
