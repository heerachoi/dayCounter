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
const SWIPE_LOCK_MS = 280;

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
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
  const ignoreClick = useRef(false);
  const swipeTimer = useRef<number | null>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);

  const grid = useMemo(
    () => getMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedShift = getShift(selected, anchor);
  const todayShift = getShift(today, anchor);
  const tomorrowShift = getShift(addDays(today, 1), anchor);
  const isViewingToday = isSameDay(selected, today);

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

  useEffect(() => {
    return () => {
      if (swipeTimer.current != null) window.clearTimeout(swipeTimer.current);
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

    ignoreClick.current = true;
    shiftMonth(dx < 0 ? 1 : -1);
    if (swipeTimer.current != null) window.clearTimeout(swipeTimer.current);
    swipeTimer.current = window.setTimeout(() => {
      ignoreClick.current = false;
      swipeTimer.current = null;
    }, SWIPE_LOCK_MS);
  }

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden="true" />

      <button
        ref={settingsTriggerRef}
        type="button"
        className="settings-trigger"
        onClick={openSettings}
        aria-label="설정"
        aria-haspopup="dialog"
        aria-expanded={settingsOpen}
      >
        설정
      </button>

      <header className="header">
        <p className="brand">주야비휴</p>
        <h1 className="title">주주야야비휴</h1>
      </header>

      <section className="glance" aria-label="오늘 한눈에">
        <div className={cx("glance-card", `shift-${todayShift}`)}>
          <div className="glance-item">
            <span className="glance-label">오늘</span>
            <span className="glance-value">
              <span className="shift-badge">{todayShift}</span>
              {shiftLabel(todayShift)}
            </span>
          </div>
          <div className="glance-divider" aria-hidden="true" />
          <div className="glance-item">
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

        {!isViewingToday && (
          <div className={cx("selected-card", `shift-${selectedShift}`)}>
            <p className="selected-date">{formatDateKo(selected)}</p>
            <p className="selected-shift">
              <span className="shift-badge">{selectedShift}</span>
              {shiftLabel(selectedShift)}
            </p>
          </div>
        )}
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

        <p className="swipe-hint">좌우로 밀어 달을 넘겨 보세요</p>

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
            const isSelected = isSameDay(date, selected);
            const isToday = isSameDay(date, today);
            const key = toInputValue(date);
            return (
              <button
                key={key}
                type="button"
                className={cx(
                  "day",
                  `shift-${shift}`,
                  isSelected && "selected",
                  isToday && "today",
                )}
                aria-label={`${formatDateKo(date)}, ${shiftLabel(shift)}`}
                aria-pressed={isSelected}
                onClick={() => {
                  if (ignoreClick.current) return;
                  goToDate(date);
                }}
              >
                <span className="day-head">
                  <span className="day-num">{date.getDate()}</span>
                  {isToday && <span className="today-badge">오늘</span>}
                </span>
                <span className="day-shift">{shift}</span>
              </button>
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
          anchor={anchor}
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
  anchor,
  onDraftChange,
  onClose,
  onSave,
}: {
  draftAnchor: string;
  anchor: Date;
  onDraftChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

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
        className="settings-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="settings-title">
          설정
        </h2>
        <p id={descId} className="settings-desc">
          주주야야비휴 사이클이 시작되는 날을 정해요. 그날부터 주간으로
          시작합니다.
        </p>
        <label className="search-label" htmlFor="anchor-date">
          시작일
        </label>
        <input
          ref={inputRef}
          id="anchor-date"
          className="settings-input"
          type="date"
          value={draftAnchor}
          onChange={(e) => onDraftChange(e.target.value)}
        />
        <p className="settings-note">현재 시작일: {formatDateKo(anchor)}</p>
        <div className="settings-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn primary" onClick={onSave}>
            저장
          </button>
        </div>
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
