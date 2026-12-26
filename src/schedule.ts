export type Shift = "주" | "야" | "비" | "휴";
export type DayStatus = Shift | "휴가";

export const CYCLE: Shift[] = ["주", "주", "야", "야", "비", "휴"];

export const DAY_STATUSES: DayStatus[] = ["주", "야", "비", "휴", "휴가"];

const SHIFT_LABELS: Record<DayStatus, string> = {
  주: "주간",
  야: "야간",
  비: "비번",
  휴: "휴무",
  휴가: "휴가",
};

/** 기본 기준일: 2026-11-30 = 주 (사이클 시작) */
export const DEFAULT_ANCHOR = new Date(2026, 10, 30);

export const ANCHOR_STORAGE_KEY = "juyabihu-anchor";
export const VACATION_STORAGE_KEY = "juyabihu-vacations";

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

// Vacation overrides the display, never the position in the six-day cycle.
export function getDayStatus(
  date: Date,
  anchor: Date,
  vacations: ReadonlySet<string>,
): DayStatus {
  return vacations.has(toInputValue(date)) ? "휴가" : getShift(date, anchor);
}

export function shiftLabel(shift: DayStatus): string {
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

export function loadVacations(): Set<string> {
  try {
    const raw = localStorage.getItem(VACATION_STORAGE_KEY);
    const dates: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(dates)) {
      return new Set(
        dates.filter((day) => typeof day === "string" && parseDateInput(day)),
      );
    }
  } catch {
    // Invalid data or unavailable storage should not prevent the calendar loading.
  }
  return new Set();
}

export function saveVacations(dates: ReadonlySet<string>): boolean {
  try {
    localStorage.setItem(VACATION_STORAGE_KEY, JSON.stringify([...dates]));
    return true;
  } catch {
    return false;
  }
}

// Keep individual local dates as the storage format, including previously saved days.
export function vacationDates(start: Date, end: Date): string[] {
  const dates: string[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    dates.push(toInputValue(day));
  }
  return dates;
}

/** Group consecutive days after filtering so totals and removals stay within the year. */
export function vacationPeriods(vacations: ReadonlySet<string>, year: number): string[][] {
  const dates = [...vacations].filter((key) => key.startsWith(`${year}-`)).sort();
  const periods: string[][] = [];
  for (const date of dates) {
    const last = periods.at(-1);
    const previous = last?.at(-1);
    if (last && previous && toInputValue(addDays(parseDateInput(previous)!, 1)) === date) {
      last.push(date);
    } else {
      periods.push([date]);
    }
  }
  return periods;
}
