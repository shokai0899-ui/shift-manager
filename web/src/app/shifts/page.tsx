import PageHeader from "@/components/PageHeader";
import { fmtDate, fmtHours, workedMinutes } from "@/lib/calc";
import { currentUserId, shifts, staffById } from "@/lib/mock";

export default function ShiftsPage() {
  const confirmed = shifts
    .filter((s) => s.status === "confirmed")
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  const myNext = confirmed.find((s) => s.staffId === currentUserId);

  const dates = [...new Set(confirmed.map((s) => s.date))];

  return (
    <div className="p-4">
      <PageHeader title="確定シフト" subtitle="あなた＝佐藤（デモ）" />

      {myNext && (
        <div className="mb-4 rounded-xl bg-indigo-600 p-4 text-white">
          <div className="text-xs opacity-80">▶ あなたの次のシフト</div>
          <div className="mt-1 text-lg font-bold">
            {fmtDate(myNext.date)}　{myNext.start}–{myNext.end}
          </div>
          <div className="text-xs opacity-80">
            実働 {fmtHours(workedMinutes(myNext))}
            {myNext.breakMinutes > 0 ? `（休憩${myNext.breakMinutes}分）` : ""}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {dates.map((date) => (
          <section key={date}>
            <h2 className="mb-1 text-sm font-semibold text-zinc-600">
              {fmtDate(date)}
            </h2>
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {confirmed
                .filter((s) => s.date === date)
                .map((s) => {
                  const st = staffById(s.staffId);
                  const mine = s.staffId === currentUserId;
                  return (
                    <li
                      key={s.id}
                      className={`flex items-center justify-between px-3 py-2 text-sm ${
                        mine ? "bg-indigo-50" : ""
                      }`}
                    >
                      <span>
                        {mine && <span className="mr-1">★</span>}
                        {st?.name}
                        {st?.isVeteran ? (
                          <span className="ml-1 text-xs text-amber-600">(V)</span>
                        ) : null}
                      </span>
                      <span className="tabular-nums text-zinc-600">
                        {s.start}–{s.end}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
