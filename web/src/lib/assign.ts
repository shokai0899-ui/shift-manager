import { parseHM } from "./calc";
import type { RequestEntry, ShiftEntry, Staff, StaffingNeed } from "./types";

/**
 * デモ用の自動割当エンジン（貪欲法）。
 * - ハード制約: NG（is_available=false／希望なし）の人は割り当てない。
 * - ソフト目的: 各日にベテランを最低1人、そのうえで人件費（時給）を最小化。
 * 本番では OR-Tools 等の制約最適化に置き換える前提。
 */

/** 労働時間から法定休憩を自動決定（6h超=45分／8h超=60分）。 */
export function autoBreak(durationMin: number): number {
  if (durationMin > 8 * 60) return 60;
  if (durationMin > 6 * 60) return 45;
  return 0;
}

export interface DateAssignment {
  date: string;
  required: number;
  assigned: ShiftEntry[];
  unmet: number; // 不足枠数
  hasVeteran: boolean;
}

export interface AssignOutput {
  byDate: DateAssignment[];
  shifts: ShiftEntry[];
  metrics: {
    unmetSlots: number; // 合計未充足
    laborCost: number; // 人件費見込
    fillRate: number; // 必要に対する充足率（%）
    veteranCoverage: number; // ベテランがいる日の割合（%）
  };
}

export function autoAssign(
  needs: StaffingNeed[],
  requests: RequestEntry[],
  staffList: Staff[],
): AssignOutput {
  const staffMap = new Map(staffList.map((s) => [s.id, s]));
  const byDate: DateAssignment[] = [];
  const allShifts: ShiftEntry[] = [];

  for (const need of [...needs].sort((a, b) => a.date.localeCompare(b.date))) {
    // 候補 = その日に「入れる」希望を出した人だけ（NG・未提出は除外＝ハード制約）
    const candidates = requests
      .filter(
        (r) =>
          r.date === need.date &&
          r.available &&
          r.start &&
          r.end &&
          staffMap.has(r.staffId),
      )
      .map((r) => ({ req: r, staff: staffMap.get(r.staffId)! }));

    // 人件費を抑えるため時給の安い順に選ぶ
    candidates.sort((a, b) => a.staff.hourlyWage - b.staff.hourlyWage);
    const selected = candidates.slice(0, need.required);

    // ベテランを最低1人確保：いなければ最安ベテランと選内で最も高給の非ベテランを入替
    const veteranAvailable = candidates.some((c) => c.staff.isVeteran);
    if (selected.length > 0 && !selected.some((c) => c.staff.isVeteran) && veteranAvailable) {
      const vet = candidates.find((c) => c.staff.isVeteran)!;
      let dropIdx = -1;
      let maxWage = -1;
      selected.forEach((c, i) => {
        if (!c.staff.isVeteran && c.staff.hourlyWage > maxWage) {
          maxWage = c.staff.hourlyWage;
          dropIdx = i;
        }
      });
      if (dropIdx >= 0) selected[dropIdx] = vet;
    }

    const dayShifts: ShiftEntry[] = selected.map((c, i) => {
      const dur = parseHM(c.req.end!) - parseHM(c.req.start!);
      return {
        id: `auto-${need.date}-${i}`,
        staffId: c.staff.id,
        date: need.date,
        start: c.req.start!,
        end: c.req.end!,
        breakMinutes: autoBreak(dur),
        status: "draft",
      };
    });

    allShifts.push(...dayShifts);
    byDate.push({
      date: need.date,
      required: need.required,
      assigned: dayShifts,
      unmet: Math.max(0, need.required - dayShifts.length),
      hasVeteran: selected.some((c) => c.staff.isVeteran),
    });
  }

  const totalReq = needs.reduce((a, n) => a + n.required, 0);
  const filled = byDate.reduce(
    (a, d) => a + Math.min(d.assigned.length, d.required),
    0,
  );
  const laborCost = allShifts.reduce((a, s) => {
    const st = staffMap.get(s.staffId)!;
    const mins = parseHM(s.end) - parseHM(s.start) - s.breakMinutes;
    return a + Math.round((st.hourlyWage * mins) / 60);
  }, 0);
  const veteranDays = byDate.filter((d) => d.hasVeteran).length;

  return {
    byDate,
    shifts: allShifts,
    metrics: {
      unmetSlots: byDate.reduce((a, d) => a + d.unmet, 0),
      laborCost,
      fillRate: totalReq ? Math.round((filled / totalReq) * 100) : 0,
      veteranCoverage: byDate.length
        ? Math.round((veteranDays / byDate.length) * 100)
        : 0,
    },
  };
}
