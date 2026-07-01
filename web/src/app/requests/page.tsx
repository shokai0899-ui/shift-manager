"use client";

import { useMemo, useState } from "react";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { fmtDate } from "@/lib/calc";
import { myRequests, period, periodDates } from "@/lib/mock";

/** 各日の入力状態。null = 未入力。 */
type DayState = { available: boolean; start: string; end: string } | null;

function chip(s: DayState): { text: string; cls: string } {
  if (s === null) return { text: "未入力", cls: "bg-zinc-100 text-zinc-400" };
  if (!s.available) return { text: "NG", cls: "bg-rose-100 text-rose-600" };
  return { text: `${s.start}–${s.end}`, cls: "bg-emerald-100 text-emerald-700" };
}

export default function RequestsPage() {
  const dates = useMemo(() => periodDates(), []);
  const initial = useMemo(() => {
    const map: Record<string, DayState> = {};
    for (const d of dates) map[d] = null;
    for (const r of myRequests) {
      map[r.date] = r.available
        ? { available: true, start: r.start ?? "", end: r.end ?? "" }
        : { available: false, start: "", end: "" };
    }
    return map;
  }, [dates]);

  const [state, setState] = useState<Record<string, DayState>>(initial);
  const [editing, setEditing] = useState<string | null>(null);

  const filled = dates.filter((d) => state[d] !== null).length;

  return (
    <div className="p-4">
      <PageHeader
        title="シフト希望 提出"
        subtitle={`${period.label}　締切 ${period.deadline.replace("T", " ")}`}
        note={`状態：${filled === dates.length ? "全日入力済み" : "一部入力"}（${filled}/${dates.length}日）`}
      />

      <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
        {dates.map((d) => {
          const c = chip(state[d]);
          return (
            <li key={d}>
              <button
                onClick={() => setEditing(d)}
                className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-zinc-50"
              >
                <span className="text-sm">{fmtDate(d)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${c.cls}`}>
                  {c.text}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => alert("デモ：下書きを保存しました")}
        >
          下書き保存
        </Button>
        <Button
          variant="primary"
          className="flex-1"
          onClick={() => alert("デモ：希望を提出しました")}
        >
          提出する
        </Button>
      </div>

      {editing && (
        <EditModal
          date={editing}
          value={state[editing]}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            setState((prev) => ({ ...prev, [editing]: v }));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function EditModal({
  date,
  value,
  onSave,
  onClose,
}: {
  date: string;
  value: DayState;
  onSave: (v: DayState) => void;
  onClose: () => void;
}) {
  const [available, setAvailable] = useState(value?.available ?? true);
  const [start, setStart] = useState(value?.start || "10:00");
  const [end, setEnd] = useState(value?.end || "18:00");

  function save() {
    if (available && start >= end) {
      alert("終了は開始より後にしてください");
      return;
    }
    onSave(available ? { available: true, start, end } : { available: false, start: "", end: "" });
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40">
      <div className="w-full max-w-xl rounded-t-2xl bg-white p-5">
        <h2 className="mb-4 text-base font-bold">{fmtDate(date)}</h2>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={available}
              onChange={() => setAvailable(true)}
            />
            入れる
          </label>
          {available && (
            <div className="ml-6 flex items-center gap-2 text-sm">
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="rounded border border-zinc-300 px-2 py-1"
              />
              <span>–</span>
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="rounded border border-zinc-300 px-2 py-1"
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={!available}
              onChange={() => setAvailable(false)}
            />
            この日は入れない（NG）
          </label>
        </div>

        <div className="mt-5 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            キャンセル
          </Button>
          <Button variant="primary" className="flex-1" onClick={save}>
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}
