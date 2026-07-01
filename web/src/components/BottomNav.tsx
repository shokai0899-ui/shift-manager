"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/requests", label: "希望", icon: "📝" },
  { href: "/shifts", label: "シフト", icon: "📅" },
  { href: "/payroll", label: "給料", icon: "💰" },
  { href: "/board", label: "割当", icon: "🗂️" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-xl border-t border-zinc-200 bg-white">
      {TABS.map((tab) => {
        const active =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
              active
                ? "font-medium text-indigo-600"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <span className="text-lg leading-none">{tab.icon}</span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
