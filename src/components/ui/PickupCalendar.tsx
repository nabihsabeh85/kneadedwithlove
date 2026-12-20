import { useEffect, useMemo, useState } from "react";
import {
  addDaysYmd,
  formatPickupDateLabel,
  parseYmd,
  PICKUP_BREAK,
  toYmd,
  upcomingBreakDates,
} from "../../lib/pickupAvailability";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type PickupCalendarProps = {
  availableDates: readonly string[];
  value: string;
  onChange: (ymd: string) => void;
  disabled?: boolean;
};

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function monthKeys(dates: Iterable<string>): Set<string> {
  const keys = new Set<string>();
  for (const date of dates) {
    const parsed = parseYmd(date);
    if (parsed) keys.add(monthKey(parsed.year, parsed.month));
  }
  return keys;
}

/** "January 2" */
function formatMonthDay(ymd: string): string {
  const parsed = parseYmd(ymd);
  if (!parsed) return ymd;
  return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(
    new Date(parsed.year, parsed.month - 1, parsed.day),
  );
}

function startOfCalendar(year: number, month: number): string {
  const first = new Date(year, month - 1, 1);
  const sundayOffset = first.getDay();
  return addDaysYmd(toYmd(year, month, 1), -sundayOffset);
}

export function PickupCalendar({
  availableDates,
  value,
  onChange,
  disabled = false,
}: PickupCalendarProps) {
  const available = useMemo(() => new Set(availableDates), [availableDates]);
  const sorted = useMemo(() => [...availableDates].sort(), [availableDates]);
  const availableMonths = useMemo(() => monthKeys(sorted), [sorted]);
  const breakDates = useMemo(() => new Set(upcomingBreakDates(new Date())), []);
  // Break months stay reachable so customers can see why those days are closed.
  const browsableMonths = useMemo(
    () => [...availableMonths, ...monthKeys(breakDates)],
    [availableMonths, breakDates],
  );
  const firstDateAfterBreak = sorted.find((date) => date > PICKUP_BREAK.end);
  const [showBreakNote, setShowBreakNote] = useState(false);

  const initialMonth = useMemo(() => {
    const seed = value && parseYmd(value) ? value : sorted[0];
    const parsed = seed ? parseYmd(seed) : null;
    const now = new Date();
    return parsed ?? { year: now.getFullYear(), month: now.getMonth() + 1 };
  }, [sorted, value]);

  const [visible, setVisible] = useState(initialMonth);

  useEffect(() => {
    const seed = value && parseYmd(value) ? value : sorted[0];
    const parsed = seed ? parseYmd(seed) : null;
    if (!parsed) return;
    setVisible((current) => {
      const currentKey = monthKey(current.year, current.month);
      if (availableMonths.has(currentKey)) return current;
      return { year: parsed.year, month: parsed.month };
    });
  }, [availableMonths, sorted, value]);

  const cells = useMemo(() => {
    const start = startOfCalendar(visible.year, visible.month);
    return Array.from({ length: 42 }, (_, index) => addDaysYmd(start, index));
  }, [visible.month, visible.year]);

  const title = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(visible.year, visible.month - 1, 1));

  const shiftMonth = (delta: number) => {
    const date = new Date(visible.year, visible.month - 1 + delta, 1);
    setVisible({ year: date.getFullYear(), month: date.getMonth() + 1 });
  };

  const prevMonth = new Date(visible.year, visible.month - 2, 1);
  const nextMonth = new Date(visible.year, visible.month, 1);
  const canGoPrev = browsableMonths.some(
    (key) => key <= monthKey(prevMonth.getFullYear(), prevMonth.getMonth() + 1),
  );
  const canGoNext = browsableMonths.some(
    (key) => key >= monthKey(nextMonth.getFullYear(), nextMonth.getMonth() + 1),
  );

  if (sorted.length === 0) {
    return (
      <p className="rounded-2xl border border-lavender/40 bg-white px-4 py-3 font-body text-sm text-warm-gray">
        No pickup dates are open right now. Please text us and we will find a time
        that works.
      </p>
    );
  }

  return (
    <div>
      <div className="rounded-2xl border border-lavender/40 bg-white p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-lavender/70 text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => shiftMonth(-1)}
            disabled={disabled || !canGoPrev}
            aria-label="Previous month"
          >
            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <p className="font-display text-xl font-bold text-deep-blue" aria-live="polite">
            {title}
          </p>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-lavender/70 text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => shiftMonth(1)}
            disabled={disabled || !canGoNext}
            aria-label="Next month"
          >
            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="pb-1 font-body text-xs font-bold text-lavender"
            >
              {day}
            </div>
          ))}
          {cells.map((ymd) => {
            const parsed = parseYmd(ymd);
            const inMonth = parsed?.month === visible.month;
            const isAvailable = available.has(ymd);
            const isSelected = value === ymd;
            const isBreak = !isAvailable && breakDates.has(ymd);

            return (
              <button
                key={ymd}
                type="button"
                disabled={disabled || (!isAvailable && !isBreak)}
                onClick={() => {
                  setShowBreakNote(isBreak);
                  if (!isBreak) onChange(ymd);
                }}
                aria-label={
                  isBreak
                    ? `${formatPickupDateLabel(ymd)}, closed for vacation`
                    : formatPickupDateLabel(ymd)
                }
                aria-pressed={isBreak ? undefined : isSelected}
                className={`flex h-11 items-center justify-center rounded-xl font-body text-sm transition-colors ${
                  isSelected
                    ? "bg-deep-blue font-bold text-white"
                    : isAvailable
                      ? `bg-light-lavender/70 font-semibold text-deep-blue hover:bg-light-lavender ${
                          inMonth ? "" : "ring-1 ring-inset ring-lavender/40"
                        }`
                      : isBreak
                        ? "text-warm-gray/80 line-through hover:bg-light-lavender/40"
                        : "text-warm-gray/40"
                } disabled:cursor-not-allowed`}
              >
                {parsed?.day}
              </button>
            );
          })}
        </div>
      </div>
      <div role="status">
        {showBreakNote ? (
          <div className="mt-3 rounded-2xl border border-lavender/40 bg-light-lavender/50 px-4 py-3">
            <p className="font-display text-xl font-bold text-deep-blue">
              I'm taking a little break
            </p>
            <p className="mt-1 font-body text-sm leading-relaxed text-warm-gray">
              The oven is resting while I'm on vacation through{" "}
              {formatMonthDay(PICKUP_BREAK.end)}.{" "}
              {firstDateAfterBreak ? (
                <>
                  Pickups start again{" "}
                  <strong className="text-deep-blue">
                    {formatMonthDay(firstDateAfterBreak)}
                  </strong>
                  , so choose any highlighted date from then on.{" "}
                </>
              ) : null}
              I can't wait to bake for you!
            </p>
            <p className="mt-1 font-script text-2xl text-lavender">Veronica</p>
          </div>
        ) : null}
      </div>
      {value ? (
        <p className="mt-3 font-body text-sm text-deep-blue">
          Pickup on <strong>{formatPickupDateLabel(value)}</strong>
        </p>
      ) : showBreakNote ? null : (
        <p className="mt-3 font-body text-sm text-warm-gray">
          Choose a date at least 2 days out. Orders after 12pm Eastern count from
          the next morning.
        </p>
      )}
    </div>
  );
}
