import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import {
  addDays,
  formatDateKo,
  getMonthGrid,
  getShift,
  isSameDay,
  loadAnchor,
  parseDateInput,
  saveAnchor,
  shiftLabel,
  SHIFTS,
  toInputValue,
  todayLocal,
  type Shift,
} from "./schedule";
import "./App.css";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];
const SWIPE_THRESHOLD = 48;
const APP_VERSION = "1.0.1";

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

function formatDraftAnchor(value: string): string {
  const date = parseDateInput(value);
  return date ? formatDateKo(date) : value;
}

export default function App() {
  const [today, setToday] = useState(todayLocal);
  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [selected, setSelected] = useState(() => today);
  const [anchor, setAnchor] = useState(loadAnchor);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftAnchor, setDraftAnchor] = useState(() => toInputValue(anchor));
  const [slideDir, setSlideDir] = useState<"left" | "right" | "">("");

  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);

  const grid = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const todayShift = getShift(today, anchor);
  const tomorrowShift = getShift(addDays(today, 1), anchor);

  // Keep "today" accurate if the tab stays open past midnight
  useEffect(() => {
    function syncToday() {
      const next = todayLocal();
      setToday((prev) => (isSameDay(prev, next) ? prev : next));
    }

    syncToday();
    document.addEventListener("visibilitychange", syncToday);
    window.addEventListener("focus", syncToday);
    return () => {
      document.removeEventListener("visibilitychange", syncToday);
      window.removeEventListener("focus", syncToday);
    };
  }, []);

  function goToDate(date: Date) {
    setSelected(date);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  }

  function shiftMonth(delta: number) {
    setSlideDir(delta > 0 ? "left" : "right");
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function shiftYear(delta: number) {
    setViewYear((y) => y + delta);
  }

  function openSettings() {
    setDraftAnchor(toInputValue(anchor));
    setSettingsOpen(true);
  }

  function closeSettings() {
    setSettingsOpen(false);
    settingsTriggerRef.current?.focus();
  }

  function saveSettings() {
    const date = parseDateInput(draftAnchor);
    if (!date) return;
    setAnchor(date);
    saveAnchor(date);
    closeSettings();
  }

  function onTouchStart(e: TouchEvent) {
    const t = e.changedTouches[0];
    if (!t) return;
    touchStart.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e: TouchEvent) {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    if (!t) {
      touchStart.current = null;
      return;
    }

    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.2) {
      return;
    }

    shiftMonth(dx < 0 ? 1 : -1);
  }

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden="true" />

      <header className="header">
        <div className="header-top">
          <h1 className="brand">주야비휴</h1>
          <button
            ref={settingsTriggerRef}
            type="button"
            className="settings-trigger"
            onClick={openSettings}
            aria-label="설정"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
          >
            <svg
              className="settings-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.22l2.39-.96c.5.39 1.04.71 1.63.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.55 1.63-.94l2.39.96c.25.12.54.02.68-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z"
              />
            </svg>
          </button>
        </div>
      </header>

      <section className="glance" aria-label="오늘 한눈에">
        <div
          className={cx(
            "glance-card",
            `today-${todayShift}`,
            `tomorrow-${tomorrowShift}`,
          )}
        >
          <div className={cx("glance-item", `shift-${todayShift}`)}>
            <span className="glance-label">오늘</span>
            <span className="glance-value">
              <span className="shift-badge">{todayShift}</span>
              {shiftLabel(todayShift)}
            </span>
          </div>
          <div className="glance-divider" aria-hidden="true" />
          <div className={cx("glance-item", `shift-${tomorrowShift}`)}>
            <span className="glance-label">내일</span>
            <span className="glance-value">
              <span className="shift-badge">{tomorrowShift}</span>
              {shiftLabel(tomorrowShift)}
            </span>
          </div>
        </div>
      </section>

      <section className="search-panel" aria-label="날짜 검색">
        <div className="search-form">
          <label className="search-label" htmlFor="date-search">
            날짜 이동
          </label>
          <div className="search-row">
            <input
              id="date-search"
              type="date"
              value={toInputValue(selected)}
              onChange={(e) => {
                const date = parseDateInput(e.target.value);
                if (date) goToDate(date);
              }}
            />
            <button
              type="button"
              className="btn ghost"
              onClick={() => goToDate(today)}
            >
              오늘
            </button>
          </div>
        </div>
      </section>

      <section
        className="calendar"
        aria-label="월간 달력"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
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

        <div
          key={`${viewYear}-${viewMonth}`}
          className={cx("day-grid", `slide-${slideDir || "in"}`)}
          onAnimationEnd={() => setSlideDir("")}
        >
          {grid.map((date, i) => {
            if (!date) {
              return <div key={`empty-${i}`} className="day empty" />;
            }
            const shift = getShift(date, anchor);
            const isToday = isSameDay(date, today);
            const key = toInputValue(date);
            return (
              <div
                key={key}
                className={cx("day", `shift-${shift}`, isToday && "today")}
                aria-label={`${formatDateKo(date)}, ${shiftLabel(shift)}`}
              >
                <span className="day-head">
                  <span className="day-num">{date.getDate()}</span>
                  {isToday && <span className="today-badge">오늘</span>}
                </span>
                <span className="day-shift">{shift}</span>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="legend">
        {SHIFTS.map((shift) => (
          <LegendItem key={shift} shift={shift} />
        ))}
      </footer>

      {settingsOpen && (
        <SettingsSheet
          draftAnchor={draftAnchor}
          onDraftChange={setDraftAnchor}
          onClose={closeSettings}
          onSave={saveSettings}
        />
      )}
    </div>
  );
}

function SettingsSheet({
  draftAnchor,
  onDraftChange,
  onClose,
  onSave,
}: {
  draftAnchor: string;
  onDraftChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus the sheet, not the date input — focusing date opens the picker on mobile
    sheetRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCloseRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      className="settings-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className="settings-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="settings-title">
          설정
        </h2>
        <p id={descId} className="settings-desc">
          주주야야비휴 사이클이 시작되는 날을 정해요.
          <br />
          그날부터 주간으로 시작합니다.
        </p>
        <label className="search-label" htmlFor="anchor-date">
          시작일
        </label>
        <div className="settings-field">
          <span className="settings-date-text" aria-hidden="true">
            {formatDraftAnchor(draftAnchor)}
          </span>
          <input
            id="anchor-date"
            className="settings-date-native"
            type="date"
            value={draftAnchor}
            onChange={(e) => onDraftChange(e.target.value)}
          />
        </div>
        <div className="settings-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn primary" onClick={onSave}>
            저장
          </button>
        </div>
        <p className="settings-version">v{APP_VERSION}</p>
      </div>
    </div>
  );
}

function LegendItem({ shift }: { shift: Shift }) {
  return (
    <div className={cx("legend-item", `shift-${shift}`)}>
      <span className="legend-mark">{shift}</span>
      <span>{shiftLabel(shift)}</span>
    </div>
  );
}
