import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shift, calendarDate } from "./model";
import { useLocale } from "./locale";
export function Calendar({
  day,
  choose,
  marked,
}: {
  day: string;
  choose: (day: string) => void;
  marked?: (day: string) => boolean;
}) {
  const { fmt, t, jalali, cal, n } = useLocale();
  const [cursor, set] = useState(day);
  const date = calendarDate(cursor, cal),
    first = date.set({ day: 1 }),
    start = first.toString();
  const offset = (new Date(start).getUTCDay() + (jalali ? 1 : 6)) % 7;
  return (
    <section className="month">
      <header>
        <button
          type="button"
          aria-label={t("Previous month")}
          onClick={() => set(first.subtract({ months: 1 }).toString())}
        >
          <ChevronLeft />
        </button>
        <b>{fmt(start, { month: "long", year: "numeric" })}</b>
        <button
          type="button"
          aria-label={t("Next month")}
          onClick={() => set(first.add({ months: 1 }).toString())}
        >
          <ChevronRight />
        </button>
      </header>
      <div className="dates">
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>
            {fmt(shift(start, i - offset), { weekday: "short" })}
          </small>
        ))}
        {Array.from({ length: date.calendar.getDaysInMonth(first) }, (_, i) => {
          const d = shift(start, i);
          return (
            <button
              type="button"
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              key={d}
              aria-label={fmt(d)}
              aria-pressed={d === day}
              className={
                (d === day ? "chosen " : "") + (marked?.(d) ? "marked" : "")
              }
              onClick={() => choose(d)}
            >
              {n(i + 1)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
export function DatePicker({
  day,
  choose,
}: {
  day: string;
  choose: (d: string) => void;
}) {
  const { fmt, t } = useLocale();
  const [show, S] = useState(false);
  return (
    <div className="picker">
      <button type="button" aria-expanded={show} onClick={() => S(!show)}>
        {t("Start date")} · {fmt(day)}
      </button>
      {show && (
        <Calendar
          day={day}
          choose={(d) => {
            choose(d);
            S(false);
          }}
        />
      )}
    </div>
  );
}
