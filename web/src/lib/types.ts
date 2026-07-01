/** ドメイン型。DATA_MODEL.md のテーブルに対応（デモ用に簡約）。 */

export type Role = "admin" | "staff";

export interface Staff {
  id: string;
  name: string;
  role: Role;
  hourlyWage: number; // 時給（円）
  commuteDaily: number; // 交通費（円/出勤日）
  isVeteran: boolean;
}

export interface ShiftEntry {
  id: string;
  staffId: string;
  date: string; // 'YYYY-MM-DD'
  start: string; // 'HH:MM'
  end: string; // 'HH:MM'
  breakMinutes: number; // 休憩（分・自動計算）
  status: "draft" | "confirmed";
}

export interface RequestEntry {
  staffId: string;
  date: string; // 'YYYY-MM-DD'
  available: boolean; // true=入れる / false=NG
  start?: string;
  end?: string;
}

export interface StaffingNeed {
  date: string; // 'YYYY-MM-DD'
  required: number; // 必要人数
}

export interface Period {
  id: string;
  startDate: string;
  endDate: string;
  deadline: string; // 'YYYY-MM-DDTHH:MM'
  label: string; // '7/16–7/31'
}
