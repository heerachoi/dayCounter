import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  getDayStatus,
  getShift,
  loadVacations,
  parseDateInput,
  vacationDates,
  vacationPeriods,
  saveVacations,
  shiftLabel,
  VACATION_STORAGE_KEY,
} from "../src/schedule.ts";

test("휴가로 표시한 날만 바뀌고 주주야야비휴 순서는 유지된다", () => {
  const anchor = new Date(2026, 11, 30);
  const days = new Set(["2026-12-31", "2027-01-01"]);
  const status = (offset) => getDayStatus(addDays(anchor, offset), anchor, days);
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map(status),
    ["주", "휴가", "휴가", "야", "비", "휴", "주"],
  );
  assert.equal(shiftLabel(status(5)), "휴무");
  assert.equal(shiftLabel(status(1)), "휴가");

  const newAnchor = new Date(2027, 0, 2);
  const date = new Date(2027, 0, 1);
  assert.equal(getDayStatus(date, newAnchor, days), "휴가");
  days.delete("2027-01-01");
  assert.equal(getDayStatus(date, newAnchor, days), getShift(date, newAnchor));
  assert.equal(status(1), "휴가");
});

test("휴가일을 로컬에 저장하고 잘못된 날짜와 저장소 오류를 처리한다", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  assert.deepEqual(loadVacations(), new Set());
  const dates = new Set(["2028-02-29", "2028-03-01"]);
  assert.equal(saveVacations(dates), true);
  assert.deepEqual(loadVacations(), dates);
  data.set(VACATION_STORAGE_KEY, '["2028-02-29", "2027-02-29", null, "2028-02-29"]');
  assert.deepEqual(loadVacations(), new Set(["2028-02-29"]));
  data.set(VACATION_STORAGE_KEY, "{");
  assert.deepEqual(loadVacations(), new Set());
  storage.setItem = () => {
    throw new Error("Storage blocked");
  };
  assert.equal(saveVacations(dates), false);
});

test("시작일과 종료일을 포함하며 하루, 윤년, 연말과 역순을 처리한다", () => {
  const range = (start, end) => vacationDates(parseDateInput(start), parseDateInput(end));
  assert.deepEqual(range("2026-12-25", "2026-12-25"), ["2026-12-25"]);
  assert.deepEqual(range("2026-12-31", "2027-01-02"), [
    "2026-12-31", "2027-01-01", "2027-01-02",
  ]);
  assert.deepEqual(range("2028-02-28", "2028-03-01"), [
    "2028-02-28", "2028-02-29", "2028-03-01",
  ]);
  assert.deepEqual(range("2026-03-07", "2026-03-09"), [
    "2026-03-07", "2026-03-08", "2026-03-09",
  ]);
  assert.deepEqual(range("2026-12-31", "2026-12-30"), []);
});

test("기존 단일 휴가와 겹치는 기간을 중복 없이 합산하고 연도별로 나눈다", () => {
  const dates = new Set(["2027-01-02", "2026-12-31", "2026-03-01"]);
  vacationDates(new Date(2026, 11, 30), new Date(2027, 0, 3)).forEach((d) => dates.add(d));
  assert.equal(dates.size, 6);
  assert.deepEqual(vacationPeriods(dates, 2026), [
    ["2026-03-01"], ["2026-12-30", "2026-12-31"],
  ]);
  assert.deepEqual(vacationPeriods(dates, 2027), [
    ["2027-01-01", "2027-01-02", "2027-01-03"],
  ]);
  assert.deepEqual(vacationPeriods(dates, 2025), []);
  dates.delete("2027-01-02");
  assert.deepEqual(vacationPeriods(dates, 2027), [["2027-01-01"], ["2027-01-03"]]);
});
