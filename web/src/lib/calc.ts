import type { ShiftEntry, Staff } from "./types";

/** 表示・給料計算のための純粋関数群（デモの簡易版）。 */

const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"];

/** 'HH:MM' を 0時からの分に変換。 */
export function parseHM(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

/** 円表記。 */
export function yen(n: number): string {
  return `¥${n.toLocaleString("ja-JP")}`;
}

/** 分 → '5.0h' 表記。 */
export function fmtHours(minutes: number): string {
  return `${(minutes / 60).toFixed(1)}h`;
}

/** 'YYYY-MM-DD' → '7/16(水)'。 */
export function fmtDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAY_JA[d.getDay()]})`;
}

/** 区間 [a,b) と [c,d) の重なり（分）。 */
function overlap(a: number, b: number, c: number, d: number): number {
  return Math.max(0, Math.min(b, d) - Math.max(a, c));
}

/** 深夜帯（22:00–翌05:00）に重なる分。日跨ぎしない前提の簡易版。 */
export function nightMinutes(startMin: number, endMin: number): number {
  // 一日の中の深夜帯: [0:00, 5:00) と [22:00, 24:00)
  return (
    overlap(startMin, endMin, 0, 5 * 60) +
    overlap(startMin, endMin, 22 * 60, 24 * 60)
  );
}

/** 1シフトの実労働分（休憩控除後）。 */
export function workedMinutes(shift: ShiftEntry): number {
  return parseHM(shift.end) - parseHM(shift.start) - shift.breakMinutes;
}

export interface Payroll {
  minutes: number; // 実労働（分）
  base: number; // 基本給
  night: number; // 深夜割増
  commute: number; // 交通費
  total: number;
  days: number; // 出勤日数
}

/** 確定シフトから 1 人分の給料見込みを計算（デモ=基本＋深夜割増＋交通費）。 */
export function computePayroll(s: Staff, allShifts: ShiftEntry[]): Payroll {
  let minutes = 0;
  let base = 0;
  let night = 0;
  let days = 0;

  for (const sh of allShifts) {
    if (sh.staffId !== s.id || sh.status !== "confirmed") continue;
    const st = parseHM(sh.start);
    const en = parseHM(sh.end);
    const worked = en - st - sh.breakMinutes;
    minutes += worked;
    base += Math.round((s.hourlyWage * worked) / 60);
    night += Math.round((s.hourlyWage * 0.25 * nightMinutes(st, en)) / 60);
    days += 1;
  }

  const commute = s.commuteDaily * days;
  return { minutes, base, night, commute, total: base + night + commute, days };
}
