import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "success";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800",
  secondary:
    "border border-zinc-300 text-zinc-700 hover:bg-zinc-50 active:bg-zinc-100",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800",
};

/** 全状態（hover/active/focus/disabled）を備えた共通ボタン。 */
export default function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    />
  );
}
