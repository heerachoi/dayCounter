export type Shift = "주" | "야" | "비" | "휴";

export const CYCLE: Shift[] = ["주", "주", "야", "야", "비", "휴"];

/** 기준일: 2026-12-12 = 주 (사이클 시작) */
export const ANCHOR = new Date(2026, 11, 12);

export function daysBetween(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function getShift(date: Date): Shift {
  const diff = daysBetween(ANCHOR, date);
  const index = ((diff % CYCLE.length) + CYCLE.length) % CYCLE.length;
  return CYCLE[index];
}

export function shiftLabel(shift: Shift): string {
  switch (shift) {
    case "주":
      return "주간";
    case "야":
      return "야간";
    case "비":
      return "비번";
    case "휴":
      return "휴무";
  }
}

export function getMonthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first week (0 = Mon … 6 = Sun)
  const startPad = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = [];

  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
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
