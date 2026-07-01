"use client";

import { useMemo, useState } from "react";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { autoAssign } from "@/lib/assign";
import { fmtDate, yen } from "@/lib/calc";
import { allRequests, period, staff, staffById, staffingNeeds } from "@/lib/mock";

export default function BoardPage() {
  const [assigned, setAssigned] = useState(false);
  const result = useMemo(
    () => autoAssign(staffingNeeds, allRequests, staff),
    [],
  );
  const m = result.metrics;

  return (
    <div className="p-4">
      <PageHeader title="割当ボード" subtitle={`${period.label}（管理者）`} />

      {!assigned ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center">
          <p className="mb-1 text-sm text-zinc-600">
            スタッフの希望は集まっています。
          </p>
          <p className="mb-4 text-xs text-zinc-500">
            NG厳守・ベテラン最低1人・人件費最小で、たたき台を自動生成します。
          </p>
          <Button variant="primary" className="px-5" onClick={() => setAssigned(true)}>
            ⚙ 自動割当を実行
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2 text-center">
            <Metric label="未充足" value={`${m.unmetSlots}枠`} warn={m.unmetSlots > 0} />
            <Metric label="希望充足" value={`${m.fillRate}%`} />
            <Metric label="人件費見込" value={yen(m.laborCost)} />
            <Metric
              label="ベテラン配置"
              value={`${m.veteranCoverage}%`}
              warn={m.veteranCoverage < 100}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-zinc-200">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-xs text-zinc-500">
                <tr>
                  <th className="px-2 py-2 text-left">日付</th>
                  <th className="px-2 py-2 text-left">割当</th>
                  <th className="px-2 py-2">必要</th>
                  <th className="px-2 py-2">過不足</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {result.byDate.map((d) => {
                  const diff = d.assigned.length - d.required;
                  return (
                    <tr key={d.date}>
                      <td className="whitespace-nowrap px-2 py-2">
                        {fmtDate(d.date)}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1">
                          {d.assigned.length === 0 ? (
                            <span className="text-xs text-zinc-400">未充足</span>
                          ) : (
                            d.assigned.map((s) => {
                              const st = staffById(s.staffId);
                              return (
                                <span
                                  key={s.id}
                                  className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs"
                                >
                                  {st?.name}
                                  {st?.isVeteran ? "(V)" : ""} {s.start}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">{d.required}</td>
                      <td
                        className={`px-2 py-2 text-center font-medium ${
                          diff < 0 ? "text-rose-600" : "text-emerald-600"
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff}
                        {diff < 0 ? " ⚠" : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-2 text-xs text-zinc-500">
            ※ (V)=ベテラン。NGの人は候補から除外（ハード制約）。同条件ならコストの安い人を優先。赤字は必要人数に対する不足。
          </p>

          <Button
            variant="success"
            className="mt-4 w-full"
            onClick={() =>
              alert(
                m.unmetSlots > 0
                  ? `未充足が${m.unmetSlots}枠あります。確定してよいですか？（デモ）`
                  : "デモ：確定して公開しました",
              )
            }
          >
            ✓ 確定して公開
          </Button>
        </>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 py-2">
      <div className="text-[11px] text-zinc-500">{label}</div>
      <div className={`text-sm font-bold ${warn ? "text-rose-600" : ""}`}>
        {value}
      </div>
    </div>
  );
}
