export type Shift = "주" | "야" | "비" | "휴";

export const CYCLE: Shift[] = ["주", "주", "야", "야", "비", "휴"];

export const SHIFTS: Shift[] = ["주", "야", "비", "휴"];

const SHIFT_LABELS: Record<Shift, string> = {
  주: "주간",
  야: "야간",
  비: "비번",
  휴: "휴무",
};

/** 기본 기준일: 2026-11-30 = 주 (사이클 시작) */
export const DEFAULT_ANCHOR = new Date(2026, 10, 30);

export const ANCHOR_STORAGE_KEY = "juyabihu-anchor";

export function todayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function daysBetween(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function getShift(date: Date, anchor: Date = DEFAULT_ANCHOR): Shift {
  const diff = daysBetween(anchor, date);
  const index = ((diff % CYCLE.length) + CYCLE.length) % CYCLE.length;
  return CYCLE[index] as Shift;
}

export function shiftLabel(shift: Shift): string {
  return SHIFT_LABELS[shift];
}

export function getMonthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first week (0 = Mon … 6 = Sun)
  const startPad = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = Array.from({ length: startPad }, () => null);

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(year, month, d));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDateKo(date: Date): string {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/** Local calendar key — avoid Date#toISOString (UTC) for Korea/local dates */
export function toInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parts = value.split("-").map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (y == null || m == null || d == null) return null;
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function cloneDefaultAnchor(): Date {
  return new Date(DEFAULT_ANCHOR);
}

export function loadAnchor(): Date {
  try {
    const raw = localStorage.getItem(ANCHOR_STORAGE_KEY);
    if (!raw) return cloneDefaultAnchor();
    return parseDateInput(raw) ?? cloneDefaultAnchor();
  } catch {
    return cloneDefaultAnchor();
  }
}

export function saveAnchor(date: Date): void {
  try {
    localStorage.setItem(ANCHOR_STORAGE_KEY, toInputValue(date));
  } catch {
    // ignore storage errors (private mode, quota, etc.)
  }
}
