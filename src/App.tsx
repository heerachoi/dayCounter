import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  formatDateKo,
  getMonthGrid,
  getShift,
  isSameDay,
  shiftLabel,
  type Shift,
} from "./schedule";
import "./App.css";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

function todayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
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

function toInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function App() {
  const [viewYear, setViewYear] = useState(() => todayLocal().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => todayLocal().getMonth());
  const [selected, setSelected] = useState<Date>(() => todayLocal());
  const [searchValue, setSearchValue] = useState(() => toInputValue(todayLocal()));
  const [searchError, setSearchError] = useState("");

  const grid = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedShift = getShift(selected);

  useEffect(() => {
    setSearchValue(toInputValue(selected));
  }, [selected]);

  function goToDate(date: Date) {
    setSelected(date);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
    setSearchError("");
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const date = parseDateInput(searchValue);
    if (!date) {
      setSearchError("올바른 날짜를 입력해 주세요. (예: 2026-12-12)");
      return;
    }
    goToDate(date);
  }

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function shiftYear(delta: number) {
    setViewYear((y) => y + delta);
  }

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden="true" />

      <header className="header">
        <p className="brand">근부달력</p>
        <h1 className="title">주주야야비휴</h1>
        <p className="subtitle">
          기준일 2026년 12월 12일부터 6일 주기로 순환합니다.
        </p>
      </header>

      <section className="search-panel" aria-label="날짜 검색">
        <form className="search-form" onSubmit={handleSearch}>
          <label className="search-label" htmlFor="date-search">
            날짜 이동
          </label>
          <div className="search-row">
            <input
              id="date-search"
              type="date"
              value={searchValue}
              onChange={(e) => {
                setSearchValue(e.target.value);
                setSearchError("");
              }}
            />
            <button type="submit" className="btn primary">
              이동
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => goToDate(todayLocal())}
            >
              오늘
            </button>
          </div>
          {searchError && <p className="error">{searchError}</p>}
        </form>

        <div className={`selected-card shift-${selectedShift}`}>
          <p className="selected-date">{formatDateKo(selected)}</p>
          <p className="selected-shift">
            <span className="shift-badge">{selectedShift}</span>
            {shiftLabel(selectedShift)}
          </p>
        </div>
      </section>

      <section className="calendar" aria-label="월간 달력">
        <div className="calendar-nav">
          <div className="nav-group">
            <button
              type="button"
              className="btn icon"
              onClick={() => shiftYear(-1)}
              aria-label="이전 해"
            >
              «
            </button>
            <button
              type="button"
              className="btn icon"
              onClick={() => shiftMonth(-1)}
              aria-label="이전 달"
            >
              ‹
            </button>
          </div>

          <h2 className="month-label">
            {viewYear}년 {viewMonth + 1}월
          </h2>

          <div className="nav-group">
            <button
              type="button"
              className="btn icon"
              onClick={() => shiftMonth(1)}
              aria-label="다음 달"
            >
              ›
            </button>
            <button
              type="button"
              className="btn icon"
              onClick={() => shiftYear(1)}
              aria-label="다음 해"
            >
              »
            </button>
          </div>
        </div>

        <div className="weekday-row">
          {WEEKDAYS.map((day) => (
            <div key={day} className="weekday">
              {day}
            </div>
          ))}
        </div>

        <div className="day-grid">
          {grid.map((date, i) => {
            if (!date) {
              return <div key={`empty-${i}`} className="day empty" />;
            }
            const shift = getShift(date);
            const isSelected = isSameDay(date, selected);
            const isToday = isSameDay(date, todayLocal());
            return (
              <button
                key={date.toISOString()}
                type="button"
                className={[
                  "day",
                  `shift-${shift}`,
                  isSelected ? "selected" : "",
                  isToday ? "today" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => goToDate(date)}
              >
                <span className="day-num">{date.getDate()}</span>
                <span className="day-shift">{shift}</span>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="legend">
        <LegendItem shift="주" />
        <LegendItem shift="야" />
        <LegendItem shift="비" />
        <LegendItem shift="휴" />
      </footer>
    </div>
  );
}

function LegendItem({ shift }: { shift: Shift }) {
  return (
    <div className={`legend-item shift-${shift}`}>
      <span className="legend-mark">{shift}</span>
      <span>{shiftLabel(shift)}</span>
    </div>
  );
}
