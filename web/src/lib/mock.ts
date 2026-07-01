import type {
  Period,
  RequestEntry,
  ShiftEntry,
  Staff,
  StaffingNeed,
} from "./types";

/** デモ用のダミーデータ。Supabase 接続時はここを差し替える。 */

// デモはログインなし。閲覧者=佐藤（一般スタッフ）とみなす。
export const currentUserId = "sato";

export const period: Period = {
  id: "p-2026-07-2",
  startDate: "2026-07-16",
  endDate: "2026-07-31",
  deadline: "2026-07-10T23:59",
  label: "7/16–7/31",
};

export const staff: Staff[] = [
  { id: "sato", name: "佐藤", role: "staff", hourlyWage: 1100, commuteDaily: 600, isVeteran: false },
  { id: "suzuki", name: "鈴木", role: "staff", hourlyWage: 1150, commuteDaily: 480, isVeteran: true },
  { id: "tanaka", name: "田中", role: "staff", hourlyWage: 1050, commuteDaily: 400, isVeteran: false },
  { id: "takahashi", name: "高橋", role: "staff", hourlyWage: 1300, commuteDaily: 700, isVeteran: true },
  { id: "yamada", name: "山田", role: "admin", hourlyWage: 1400, commuteDaily: 800, isVeteran: true },
];

export function staffById(id: string): Staff | undefined {
  return staff.find((s) => s.id === id);
}

/** 確定シフト（自動割当→確定済みの想定）。 */
export const shifts: ShiftEntry[] = [
  { id: "s1", staffId: "sato", date: "2026-07-16", start: "10:00", end: "15:00", breakMinutes: 0, status: "confirmed" },
  { id: "s2", staffId: "suzuki", date: "2026-07-16", start: "17:00", end: "22:00", breakMinutes: 0, status: "confirmed" },
  { id: "s3", staffId: "tanaka", date: "2026-07-17", start: "09:00", end: "14:00", breakMinutes: 0, status: "confirmed" },
  { id: "s4", staffId: "takahashi", date: "2026-07-17", start: "14:00", end: "23:00", breakMinutes: 60, status: "confirmed" },
  { id: "s5", staffId: "sato", date: "2026-07-18", start: "17:00", end: "23:00", breakMinutes: 45, status: "confirmed" },
  { id: "s6", staffId: "yamada", date: "2026-07-18", start: "12:00", end: "18:00", breakMinutes: 45, status: "confirmed" },
  { id: "s7", staffId: "yamada", date: "2026-07-19", start: "10:00", end: "15:00", breakMinutes: 0, status: "confirmed" },
  { id: "s8", staffId: "sato", date: "2026-07-19", start: "15:00", end: "20:00", breakMinutes: 0, status: "confirmed" },
  { id: "s9", staffId: "suzuki", date: "2026-07-19", start: "18:00", end: "23:00", breakMinutes: 0, status: "confirmed" },
  { id: "s10", staffId: "takahashi", date: "2026-07-20", start: "09:00", end: "17:00", breakMinutes: 45, status: "confirmed" },
  { id: "s11", staffId: "tanaka", date: "2026-07-20", start: "12:00", end: "18:00", breakMinutes: 45, status: "confirmed" },
];

/** 割当ボードで扱う対象日と必要人数。 */
export const staffingNeeds: StaffingNeed[] = [
  { date: "2026-07-16", required: 3 },
  { date: "2026-07-17", required: 2 },
  { date: "2026-07-18", required: 2 },
  { date: "2026-07-19", required: 4 },
  { date: "2026-07-20", required: 2 },
];

/** 佐藤の希望提出データ（一部の日のみ入力済み）。 */
export const myRequests: RequestEntry[] = [
  { staffId: "sato", date: "2026-07-16", available: true, start: "10:00", end: "15:00" },
  { staffId: "sato", date: "2026-07-17", available: false },
  { staffId: "sato", date: "2026-07-18", available: true, start: "17:00", end: "23:00" },
  { staffId: "sato", date: "2026-07-19", available: true, start: "15:00", end: "20:00" },
];

/** 全スタッフの希望（割当エンジンの入力）。ベテラン=鈴木/高橋/山田。 */
export const allRequests: RequestEntry[] = [
  // 7/16（必要3）候補4人
  { staffId: "sato", date: "2026-07-16", available: true, start: "10:00", end: "15:00" },
  { staffId: "suzuki", date: "2026-07-16", available: true, start: "17:00", end: "22:00" },
  { staffId: "tanaka", date: "2026-07-16", available: true, start: "09:00", end: "15:00" },
  { staffId: "yamada", date: "2026-07-16", available: true, start: "12:00", end: "18:00" },
  { staffId: "takahashi", date: "2026-07-16", available: false },
  // 7/17（必要2）候補2人
  { staffId: "tanaka", date: "2026-07-17", available: true, start: "09:00", end: "14:00" },
  { staffId: "takahashi", date: "2026-07-17", available: true, start: "14:00", end: "23:00" },
  // 7/18（必要2）候補2人
  { staffId: "sato", date: "2026-07-18", available: true, start: "17:00", end: "23:00" },
  { staffId: "yamada", date: "2026-07-18", available: true, start: "12:00", end: "18:00" },
  // 7/19（必要4）候補3人 → 1枠未充足
  { staffId: "yamada", date: "2026-07-19", available: true, start: "10:00", end: "15:00" },
  { staffId: "sato", date: "2026-07-19", available: true, start: "15:00", end: "20:00" },
  { staffId: "suzuki", date: "2026-07-19", available: true, start: "18:00", end: "23:00" },
  // 7/20（必要2）候補2人
  { staffId: "takahashi", date: "2026-07-20", available: true, start: "09:00", end: "17:00" },
  { staffId: "tanaka", date: "2026-07-20", available: true, start: "12:00", end: "18:00" },
];

/** 期間内の全日付を 'YYYY-MM-DD' で列挙する（ローカル日付・TZズレを避ける）。 */
export function periodDates(p: Period = period): string[] {
  const out: string[] = [];
  const d = new Date(`${p.startDate}T00:00:00`);
  const end = new Date(`${p.endDate}T00:00:00`);
  while (d <= end) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${day}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}
