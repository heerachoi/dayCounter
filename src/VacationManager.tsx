import { useId, useState } from "react";
import {
  daysBetween,
  parseDateInput,
  toInputValue,
  vacationDates,
  vacationPeriods,
} from "./schedule";

type Props = {
  selected: Date;
  currentYear: number;
  vacations: ReadonlySet<string>;
  onUpdate: (next: Set<string>, start?: Date) => boolean;
};

const tabs = ["휴가 등록", "휴가 목록"];
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

function shortDate(key: string) {
  const day = parseDateInput(key)!;
  return `${day.getMonth() + 1}월 ${day.getDate()}일 (${weekdays[day.getDay()]})`;
}

export default function VacationManager({
  selected,
  currentYear,
  vacations,
  onUpdate,
}: Props) {
  const id = useId();
  const [tab, setTab] = useState(0);
  const [start, setStart] = useState(() => toInputValue(selected));
  const [customEnd, setCustomEnd] = useState<string | null>(null);
  const end = customEnd ?? start;
  const [year, setYear] = useState(selected.getFullYear());
  const [error, setError] = useState(false);

  const from = parseDateInput(start);
  const to = parseDateInput(end);
  const count = from && to ? daysBetween(from, to) + 1 : 0;
  const overlap = [...vacations].filter(
    (date) => start <= date && date <= end,
  ).length;

  const years = new Set([year, currentYear, selected.getFullYear()]);
  for (const date of vacations) years.add(Number(date.slice(0, 4)));

  function changeTab(i: number) {
    setTab(i);
    setError(false);
  }

  function register() {
    if (!from || !to || count <= overlap) return;
    const next = new Set(vacations);
    for (const date of vacationDates(from, to)) next.add(date);
    setError(!onUpdate(next, from));
  }

  function remove(dates: string[]) {
    const next = new Set(vacations);
    for (const date of dates) next.delete(date);
    const saved = onUpdate(next);
    setError(!saved);
    return saved;
  }

  return (
    <div className="vacation-manager">
      <div className="vacation-tabs" role="tablist" aria-label="휴가 관리">
        {tabs.map((label, i) => (
          <button
            key={label}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={tab === i}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={tab === i ? 0 : -1}
            onClick={() => changeTab(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              const other = 1 - i;
              changeTab(other);
              document.getElementById(`${id}-tab-${other}`)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel-0`}
        aria-labelledby={`${id}-tab-0`}
        hidden={tab !== 0}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            register();
          }}
        >
          <div className="vacation-dates">
            <label>
              시작일
              <input
                type="date"
                min="0100-01-01"
                required
                max="9999-12-31"
                value={start}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value && value > end) setCustomEnd(null);
                  setStart(value);
                  setError(false);
                }}
              />
            </label>
            <label>
              종료일
              <input
                type="date"
                required
                min={start}
                max="9999-12-31"
                value={end}
                onChange={(e) => {
                  setCustomEnd(
                    e.target.value === start ? null : e.target.value,
                  );
                  setError(false);
                }}
              />
            </label>
          </div>
          <p className="vacation-note">
            하루 휴가는 시작일과 종료일을 같게 선택하세요.
          </p>
          <div className="vacation-summary" aria-live="polite">
            {!from || !to ? (
              "시작일과 종료일을 선택해 주세요."
            ) : count < 1 ? (
              "종료일은 시작일보다 빠를 수 없어요."
            ) : overlap === count ? (
              "이미 등록된 휴가 기간이에요."
            ) : (
              <>
                <span>휴가 기간</span>
                <strong>
                  총 {count}일{overlap > 0 && ` · 신규 ${count - overlap}일`}
                </strong>
              </>
            )}
          </div>
          <button
            type="submit"
            className="btn vacation"
            disabled={!from || !to || count <= overlap}
          >
            휴가 등록
          </button>
        </form>
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel-1`}
        aria-labelledby={`${id}-tab-1`}
        hidden={tab !== 1}
      >
        {tab === 1 && (
          <VacationList
            vacations={vacations}
            years={[...years].sort((a, b) => b - a)}
            year={year}
            onYearChange={(value) => {
              setYear(value);
              setError(false);
            }}
            onRemove={remove}
          />
        )}
      </div>
      {error && (
        <p role="alert">
          저장하지 못했어요. 브라우저의 저장 공간과 사이트 설정을 확인해 주세요.
        </p>
      )}
      <p className="vacation-note storage-note">
        휴가는 이 기기의 브라우저에만 저장돼요.
      </p>
    </div>
  );
}

function VacationList({
  years,
  year,
  vacations,
  onYearChange,
  onRemove,
}: {
  years: number[];
  year: number;
  vacations: ReadonlySet<string>;
  onYearChange: (year: number) => void;
  onRemove: (dates: string[]) => boolean;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [day, setDay] = useState("");
  const periods = vacationPeriods(vacations, year);
  const total = periods.reduce((n, period) => n + period.length, 0);

  return (
    <>
      <div className="vacation-year">
        <select
          aria-label="조회 연도"
          value={year}
          onChange={(e) => {
            setPending(null);
            onYearChange(Number(e.target.value));
          }}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <strong aria-live="polite">총 {total}일</strong>
      </div>
      {periods.length === 0 && (
        <p className="vacation-empty">{year}년에 등록된 휴가가 없어요.</p>
      )}
      <ul className="vacation-list">
        {periods.map((dates) => {
          const first = dates[0]!;
          const last = dates.at(-1)!;
          const label =
            dates.length === 1
              ? shortDate(first)
              : `${shortDate(first)} ~ ${shortDate(last)}`;
          const key = `${first}/${last}`;
          return (
            <li key={key}>
              <div className="vacation-row">
                <div>
                  <span>{label}</span>
                  <strong>{dates.length}일</strong>
                </div>
                {pending !== key && (
                  <button
                    type="button"
                    className="btn"
                    aria-label={`${label} 휴가 해제`}
                    onClick={() => {
                      setPending(key);
                      setDay("");
                    }}
                  >
                    해제
                  </button>
                )}
              </div>
              {pending === key && (
                <div className="vacation-confirm">
                  {dates.length > 1 && (
                    <select
                      aria-label="해제할 날짜"
                      value={day}
                      onChange={(e) => setDay(e.target.value)}
                    >
                      <option value="">전체 기간 ({dates.length}일)</option>
                      {dates.map((d) => (
                        <option key={d} value={d}>
                          {shortDate(d)}
                        </option>
                      ))}
                    </select>
                  )}
                  <p>휴가를 해제하고 원래 근무로 되돌릴까요?</p>
                  <div className="settings-actions">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => setPending(null)}
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => {
                        if (onRemove(day ? [day] : dates)) setPending(null);
                      }}
                    >
                      해제 확인
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
