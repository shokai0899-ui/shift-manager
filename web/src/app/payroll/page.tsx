import PageHeader from "@/components/PageHeader";
import { computePayroll, fmtDate, fmtHours, workedMinutes, yen } from "@/lib/calc";
import { currentUserId, period, shifts, staff, staffById } from "@/lib/mock";

export default function PayrollPage() {
  const me = staffById(currentUserId)!;
  const myPay = computePayroll(me, shifts);
  const myShifts = shifts
    .filter((s) => s.staffId === me.id && s.status === "confirmed")
    .sort((a, b) => a.date.localeCompare(b.date));

  const all = staff
    .map((s) => ({ s, p: computePayroll(s, shifts) }))
    .filter((x) => x.p.days > 0);
  const grand = all.reduce((a, x) => a + x.p.total, 0);

  return (
    <div className="p-4">
      <PageHeader
        title="給料見込み"
        subtitle={`${period.label}（確定シフト基準・デモ）`}
      />

      {/* 自分の見込み */}
      <div className="rounded-xl border border-zinc-200 p-4">
        <div className="text-center">
          <div className="text-xs text-zinc-500">あなた（{me.name}）の見込み</div>
          <div className="mt-1 text-3xl font-bold">{yen(myPay.total)}</div>
        </div>
        <dl className="mt-4 space-y-1.5 text-sm">
          <Row label={`基本給（${fmtHours(myPay.minutes)}）`} value={yen(myPay.base)} />
          <Row label="深夜割増" value={yen(myPay.night)} />
          <Row label={`交通費（${myPay.days}日）`} value={yen(myPay.commute)} />
        </dl>
      </div>

      {/* 日別内訳 */}
      <h2 className="mb-1 mt-5 text-sm font-semibold text-zinc-600">日別内訳</h2>
      <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 text-sm">
        {myShifts.map((s) => {
          const mins = workedMinutes(s);
          const pay = Math.round((me.hourlyWage * mins) / 60);
          return (
            <li key={s.id} className="flex justify-between px-3 py-2">
              <span>
                {fmtDate(s.date)}　{s.start}–{s.end}
              </span>
              <span className="tabular-nums text-zinc-600">
                {fmtHours(mins)}　{yen(pay)}
              </span>
            </li>
          );
        })}
      </ul>

      {/* 管理者：全員集計 */}
      <h2 className="mb-1 mt-6 text-sm font-semibold text-zinc-600">
        人件費見込（管理者）
      </h2>
      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-xs text-zinc-500">
            <tr>
              <th className="px-2 py-2 text-left">氏名</th>
              <th className="px-2 py-2 text-right">時間</th>
              <th className="px-2 py-2 text-right">基本</th>
              <th className="px-2 py-2 text-right">深夜</th>
              <th className="px-2 py-2 text-right">交通</th>
              <th className="px-2 py-2 text-right">合計</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {all.map(({ s, p }) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap px-2 py-2">{s.name}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {fmtHours(p.minutes)}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{yen(p.base)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{yen(p.night)}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {yen(p.commute)}
                </td>
                <td className="px-2 py-2 text-right font-medium tabular-nums">
                  {yen(p.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-zinc-200 bg-zinc-50">
              <td className="px-2 py-2 font-semibold" colSpan={5}>
                合計
              </td>
              <td className="px-2 py-2 text-right font-bold tabular-nums">
                {yen(grand)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-3 text-xs text-zinc-400">
        ※ デモは基本給＋深夜割増＋交通費のみ。時間外・休日割増・端数処理は本番で対応。
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
